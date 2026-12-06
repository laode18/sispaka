# backend/app/api/v1/websockets.py
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.websocket_manager import ws_manager

router = APIRouter()

@router.websocket("/ws/monitoring")
async def websocket_monitoring_endpoint(websocket: WebSocket):
    """
    Endpoint WebSocket untuk Admin Monitoring Real-time.
    """
    await ws_manager.connect(websocket)
    try:
        # Kirim pesan selamat datang
        await websocket.send_json({"type": "CONNECTED", "message": "Terhubung ke live tracking"})
        
        # Biarkan koneksi tetap terbuka sambil mendengarkan
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)