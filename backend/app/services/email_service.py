import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings

def _send_email_core(to_email: str, subject: str, html_content: str) -> bool:
    """Fungsi inti untuk mengirim email via SMTP atau Console Mode."""
    
    # 1. MODE CONSOLE (Untuk Development/Testing agar tidak spam email asli)
    if settings.MAIL_CONSOLE_MODE:
        print("\n" + "=" * 70)
        print("📧 [DEV MODE / CONSOLE] Email akan dikirim:")
        print("=" * 70)
        print(f"Kepada : {to_email}")
        print(f"Dari   : {settings.MAIL_FROM}")
        print(f"Subjek : {subject}")
        print("-" * 70)
        # Strip HTML tags untuk tampilan console yang rapi
        import re
        clean_text = re.sub('<.*?>', '', html_content)
        print(clean_text)
        print("=" * 70 + "\n")
        return True

    # 2. MODE SMTP ASLI (Production)
    if not settings.MAIL_USERNAME or not settings.MAIL_PASSWORD:
        print("⚠️ [EMAIL WARNING] Kredensial email tidak ditemukan di .env. Menggunakan fallback console.")
        print(f"🔗 [DEV FALLBACK] Email untuk {to_email} (Subjek: {subject})")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg['From'] = settings.MAIL_FROM
        msg['To'] = to_email
        msg['Subject'] = subject
        msg.attach(MIMEText(html_content, 'html', 'utf-8'))

        # Koneksi ke Server SMTP
        if settings.MAIL_SSL_TLS:
            server = smtplib.SMTP_SSL(settings.MAIL_SERVER, settings.MAIL_PORT)
        else:
            server = smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT)
            
        if settings.MAIL_STARTTLS:
            server.starttls()
            
        server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
        server.send_message(msg)
        server.quit()
        
        print(f"✅ [EMAIL] Berhasil dikirim ke {to_email} | Subjek: {subject}")
        return True
        
    except Exception as e:
        print(f"❌ [EMAIL ERROR] Gagal mengirim email ke {to_email}: {str(e)}")
        return False


def send_password_reset_email(user_email: str, user_name: str, reset_link: str) -> bool:
    """Mengirim email reset password untuk Admin."""
    subject = "🔒 Reset Password - SISPATA Admin"
    
    html_content = f"""
    <html>
    <body style="font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2 style="color: #183D32;">Halo, {user_name}!</h2>
        <p>Kami menerima permintaan untuk mengatur ulang kata sandi akun SISPATA Admin Anda.</p>
        <p>Klik tombol di bawah ini untuk mengatur ulang kata sandi Anda (berlaku selama 1 jam):</p>
        <p style="text-align: center; margin: 30px 0;">
            <a href="{reset_link}" style="background-color: #183D32; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                Reset Password Saya
            </a>
        </p>
        <p>Atau salin dan tempel tautan ini ke browser Anda:</p>
        <p style="background-color: #f4f4f5; padding: 10px; border-radius: 4px; word-break: break-all; font-size: 12px; color: #183D32;">
            {reset_link}
        </p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
            Jika Anda tidak meminta ini, abaikan email ini. Kata sandi Anda tidak akan berubah.
        </p>
    </body>
    </html>
    """
    return _send_email_core(user_email, subject, html_content)


def send_contact_reply_email(to_email: str, visitor_name: str, original_subject: str, reply_content: str) -> bool:
    """Mengirim balasan email untuk pesan kontak dari pengunjung."""
    subject = f"Re: {original_subject} - SISPATA Gua Liangkobori"
    
    # Ubah baris baru menjadi <br> agar rapi di HTML
    formatted_reply = reply_content.replace('\n', '<br>')
    
    html_content = f"""
    <html>
    <body style="font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2 style="color: #183D32;">Halo, {visitor_name}!</h2>
        <p>Terima kasih telah menghubungi Sistem Informasi Pariwisata Berkelanjutan (SISPATA) Kawasan Cagar Budaya Nasional Gua Liangkobori.</p>
        <p>Berikut adalah balasan untuk pertanyaan/pesan Anda:</p>
        
        <div style="background-color: #F6F7F4; padding: 20px; border-left: 4px solid #183D32; margin: 20px 0; border-radius: 4px;">
            {formatted_reply}
        </div>
        
        <p>Jika Anda memiliki pertanyaan lebih lanjut, jangan ragu untuk membalas email ini atau mengunjungi website kami.</p>
        <br>
        <p>Salam hangat,<br><strong>Tim Pengelola SISPATA Gua Liangkobori</strong><br>📍 Sulawesi Tenggara, Indonesia</p>
    </body>
    </html>
    """
    return _send_email_core(to_email, subject, html_content)