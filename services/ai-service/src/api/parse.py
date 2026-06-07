import logging
import os
import tempfile
from urllib.request import urlretrieve

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel

logger = logging.getLogger(__name__)

SERVICE_TOKEN = os.getenv("SERVICE_TOKEN", "dev-service-token-change-me")

router = APIRouter(prefix="/parse-file", tags=["parse"])


class ParseRequest(BaseModel):
    file_url: str
    file_type: str


async def verify_service_token(authorization: str = Header(None)):
    expected = f"Bearer {SERVICE_TOKEN}"
    if not authorization or authorization != expected:
        raise HTTPException(status_code=401, detail="Invalid service token")


@router.post("")
async def parse_file(
    body: ParseRequest,
    _token: None = Depends(verify_service_token),
):
    file_url = body.file_url
    file_type = body.file_type

    # 下载文件到临时目录
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=_get_extension(file_type))
    try:
        urlretrieve(file_url, tmp.name)
        text = _parse_by_type(tmp.name, file_type)
        return {"text": text}
    except Exception as e:
        logger.error("File parse error", extra={"error": str(e), "type": file_type})
        raise HTTPException(
            status_code=400,
            detail={"code": "PARSE_ERROR", "message": f"文件解析失败: {str(e)}"},
        )
    finally:
        try:
            os.unlink(tmp.name)
        except OSError:
            pass


def _get_extension(file_type: str) -> str:
    mapping = {
        "image/png": ".png",
        "image/jpeg": ".jpg",
        "image/webp": ".webp",
        "application/pdf": ".pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
        "text/plain": ".txt",
    }
    return mapping.get(file_type, ".bin")


def _parse_by_type(path: str, file_type: str) -> str:
    if file_type == "application/pdf":
        return _parse_pdf(path)
    elif file_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        return _parse_docx(path)
    elif file_type.startswith("image/"):
        return _parse_image(path)
    elif file_type.startswith("text/"):
        return _parse_text(path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")


def _parse_pdf(path: str) -> str:
    try:
        import pdfplumber
    except ImportError:
        raise ImportError("pdfplumber not installed. Run: pip install pdfplumber")

    parts: list[str] = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                parts.append(text)
    return "\n\n".join(parts) if parts else "[PDF 无文本内容]"


def _parse_docx(path: str) -> str:
    try:
        from docx import Document
    except ImportError:
        raise ImportError("python-docx not installed. Run: pip install python-docx")

    doc = Document(path)
    parts: list[str] = []
    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text)
    return "\n\n".join(parts) if parts else "[Word 文档无文本内容]"


def _parse_image(path: str) -> str:
    try:
        import easyocr
    except ImportError:
        return "[OCR 不可用：请安装 easyocr]"

    # 首次调用会自动下载模型（~100MB），后续缓存
    reader = easyocr.Reader(["ch_sim", "en"], gpu=False)
    results = reader.readtext(path, detail=0)
    return "\n".join(results) if results else "[图片中未识别到文字]"


def _parse_text(path: str) -> str:
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    return content if content.strip() else "[文件内容为空]"
