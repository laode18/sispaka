# backend/app/core/websocket_manager.py
from fastapi import WebSocket
from typing import List

class ConnectionManager:
    def __init__(self):
        # Menyimpan semua koneksi WebSocket yang aktif
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        """Kirim pesan ke semua admin yang sedang terhubung"""
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                # Jika koneksi putus, abaikan (akan di-handle oleh disconnect)
                pass

# Instance global
ws_manager = ConnectionManager()