import qrcode
from io import BytesIO
from PIL import Image
from typing import Optional

def generate_qr_code(
    data: str,
    size: int = 10,
    border: int = 4,
    fill_color: str = "black",
    back_color: str = "white"
) -> BytesIO:
    """
    Generate QR Code dan return sebagai BytesIO (bisa langsung dikirim ke frontend).
    
    Args:
        data: String yang akan di-encode (misal: "DEST-LK001-INSIDE")
        size: Ukuran box (default 10)
        border: Lebar border (default 4)
        fill_color: Warna QR (default hitam)
        back_color: Warna background (default putih)
    
    Returns:
        BytesIO object berisi gambar PNG
    """
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,  # High error correction
        box_size=size,
        border=border,
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color=fill_color, back_color=back_color)
    
    # Convert ke BytesIO
    img_byte_arr = BytesIO()
    img.save(img_byte_arr, format='PNG')
    img_byte_arr.seek(0)
    
    return img_byte_arr


def save_qr_code_to_file(data: str, file_path: str, size: int = 10):
    """
    Generate QR Code dan simpan langsung ke file.
    
    Args:
        data: String yang akan di-encode
        file_path: Path untuk menyimpan file (misal: "uploads/qrcodes/DEST-LK001.png")
        size: Ukuran box
    """
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=size,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    img.save(file_path)
    
    return file_path