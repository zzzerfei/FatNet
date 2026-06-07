import uvicorn
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from src.api.health import router as health_router
from src.api.chat import router as chat_router
from src.api.parse import router as parse_router
from src.middleware.error_handler import (
    http_exception_handler,
    validation_exception_handler,
    generic_exception_handler,
)

app = FastAPI(title="FatNet AI Service")

# ── 全局异常处理器 ──
app.add_exception_handler(Exception, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)

app.include_router(health_router)
app.include_router(chat_router)
app.include_router(parse_router)

if __name__ == "__main__":
    uvicorn.run(
        "src.main:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
    )
