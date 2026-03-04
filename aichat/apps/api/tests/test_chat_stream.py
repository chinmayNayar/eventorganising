from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _auth_headers():
    email = "stream@example.com"
    password = "testpassword123"
    client.post("/auth/signup", json={"email": email, "password": password})
    resp = client.post("/auth/login", json={"email": email, "password": password})
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_chat_stream_endpoint_basic(monkeypatch):
    headers = _auth_headers()

    resp = client.post("/conversations", json={"title": "Stream Chat"}, headers=headers)
    assert resp.status_code == 201
    convo_id = resp.json()["id"]

    from app import ai_client as ai_client_module

    async def fake_generate_response(messages, model=None, temperature=0.2, max_output_tokens=1024):
        return "Hello from test."

    monkeypatch.setattr(ai_client_module.ai_client, "generate_response", fake_generate_response)

    payload = {
        "conversation_id": convo_id,
        "message": "Hi!",
        "settings": {"model": None, "temperature": 0.2, "use_documents": False},
    }

    resp = client.post("/chat/stream", json=payload, headers=headers, stream=True)
    assert resp.status_code == 200
    data = "".join(chunk.decode("utf-8") for chunk in resp.iter_bytes())
    assert "event: token" in data or "event: done" in data

