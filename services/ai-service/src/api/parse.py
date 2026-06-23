import base64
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
    file_url: str | None = None
    file_type: str
    file_base64: str | None = None


async def verify_service_token(authorization: str = Header(None)):
    expected = f"Bearer {SERVICE_TOKEN}"
    if not authorization or authorization != expected:
        raise HTTPException(status_code=401, detail="Invalid service token")


@router.post("")
async def parse_file(
    body: ParseRequest,
    _token: None = Depends(verify_service_token),
):
    file_type = _normalize_file_type(body.file_type)

    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=_get_extension(file_type))
    try:
        if body.file_base64:
            # 直接从 base64 写入临时文件
            file_bytes = base64.b64decode(body.file_base64)
            tmp.write(file_bytes)
            tmp.flush()
        elif body.file_url:
            # 从 URL 下载（兼容旧方式）
            urlretrieve(body.file_url, tmp.name)
        else:
            raise HTTPException(status_code=400, detail="file_url 或 file_base64 必须提供一个")

        text = _parse_by_type(tmp.name, file_type)
        return {"text": text}
    except HTTPException:
        raise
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


def _normalize_file_type(file_type: str) -> str:
    """将短名（pdf/docx/txt）统一映射为 MIME 类型"""
    short_to_mime = {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "txt": "text/plain",
        "png": "image/png",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "webp": "image/webp",
    }
    return short_to_mime.get(file_type.lower(), file_type)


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
        text = _parse_pdf(path)
        # 文本量不足时触发 OCR 兜底
        if len(text.replace(" ", "").replace("\n", "")) < 100:
            logger.info("PDF text too short, triggering OCR fallback")
            ocr_text = _ocr_pdf(path)
            if ocr_text and len(ocr_text.replace(" ", "").replace("\n", "")) > len(text.replace(" ", "").replace("\n", "")):
                return ocr_text
        return text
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
        import pymupdf4llm
    except ImportError:
        raise ImportError("pymupdf4llm not installed. Run: pip install pymupdf4llm")

    md_text = pymupdf4llm.to_markdown(path)
    return md_text if md_text and md_text.strip() else "[PDF 无文本内容]"


def _ocr_pdf(path: str) -> str:
    """使用 PyMuPDF 渲染页面 + Tesseract OCR 提取文字（扫描件兜底）"""
    try:
        import fitz  # PyMuPDF
        import subprocess
    except ImportError:
        logger.warning("PyMuPDF not installed, OCR fallback unavailable")
        return ""

    # 检查 tesseract 是否可用
    try:
        subprocess.run(["tesseract", "--version"], capture_output=True, check=True, timeout=5)
    except (FileNotFoundError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
        logger.warning("Tesseract not installed or unavailable, OCR fallback skipped")
        return ""

    try:
        doc = fitz.open(path)
    except Exception as e:
        logger.warning("Failed to open PDF for OCR", extra={"error": str(e)})
        return ""

    parts: list[str] = []
    try:
        import tempfile

        for page in doc:
            # 渲染为高分辨率图片
            pix = page.get_pixmap(dpi=200)
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
                tmp.write(pix.tobytes("png"))
                tmp_path = tmp.name

            try:
                result = subprocess.run(
                    ["tesseract", tmp_path, "stdout", "-l", "chi_sim+eng", "--psm", "6"],
                    capture_output=True,
                    text=True,
                    timeout=30,
                )
                if result.stdout and result.stdout.strip():
                    parts.append(result.stdout.strip())
            except subprocess.TimeoutExpired:
                logger.warning("Tesseract OCR timeout on page")
            finally:
                try:
                    os.unlink(tmp_path)
                except OSError:
                    pass
    finally:
        doc.close()

    return "\n\n".join(parts) if parts else ""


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
