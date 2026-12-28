from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import create_app
from app.seed import seed_admin_user


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_portal.db"
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)

    monkeypatch.setattr(settings, "upload_dir", str(upload_dir))
    monkeypatch.setattr(settings, "ticket_start_number", 1001)
    monkeypatch.setattr(settings, "ticket_prefix", "ARS")

    test_engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine, future=True
    )

    Base.metadata.create_all(bind=test_engine)
    with TestingSessionLocal() as db:
        seed_admin_user(db)

    app = create_app()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    # Use raw TestClient (no lifespan seed override of production DB)
    yield TestClient(app)

    app.dependency_overrides.clear()
    test_engine.dispose()


@pytest.fixture()
def valid_png_bytes() -> bytes:
    buf = BytesIO()
    img = Image.new("RGB", (64, 64), color=(255, 111, 0))
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture()
def admin_headers(client: TestClient) -> dict[str, str]:
    resp = client.post(
        "/api/v1/admin/login",
        json={"username": settings.admin_username, "password": settings.admin_password},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
