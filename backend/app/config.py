from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Server
    APP_HOST: str = "0.0.0.0"
    APP_PORT: int = 8000
    APP_ENV: str = "development"

    # Security
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Supabase
    SUPABASE_URL: str
    SUPABASE_SERVICE_KEY: str
    SUPABASE_ANON_KEY: str

    # ML
    ONNX_MODEL_PATH: str = "app/ml/models/face_ann_model.onnx"
    LABEL_ENCODER_PATH: str = "app/ml/models/label_encoder.pkl"
    SECURE_THRESHOLD: float = 0.85
    IMG_SIZE: int = 112
    EMBED_DIM: int = 128

    # CORS
    FRONTEND_URL: str = "http://localhost:3000"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
