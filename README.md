# بوت واتساب للتشغيل على Termux

بوت واتساب بسيط مكتوب بـ Python يمكن تشغيله على Termux أو أي بيئة Linux.

## المميزات

- ✅ رد تلقائي على الرسائل
- ✅ إرسال رسائل مجدولة
- ✅ قراءة الرسائل الواردة
- ✅ يعمل على Termux
- ✅ يمكن ربطه بخادم SSH

## المتطلبات

- Python 3.7+
- Google Chrome أو Chromium
- ChromeDriver
- اتصال بالإنترنت

## التثبيت

### على Termux:

```bash
# تحديث الحزم
pkg update && pkg upgrade

# تثبيت Python و Git
pkg install python git

# تثبيت Chrome (اختياري - يمكن استخدام chromium)
pkg install chromium

# استنساخ المشروع
git clone https://github.com/your-username/whatsapp-bot-project.git
cd whatsapp-bot-project

# تثبيت المتطلبات
pip install -r requirements.txt
```

### على Ubuntu/Debian:

```bash
# تثبيت المتطلبات
sudo apt update
sudo apt install python3 python3-pip git chromium-browser

# استنساخ المشروع
git clone https://github.com/your-username/whatsapp-bot-project.git
cd whatsapp-bot-project

# تثبيت مكتبات Python
pip3 install -r requirements.txt
```

## الاستخدام

### تشغيل البوت محلياً:

```bash
python3 whatsapp_bot.py
```

### تشغيل البوت في الخلفية:

```bash
nohup python3 whatsapp_bot.py &
```

### إيقاف البوت:

```bash
# العثور على معرف العملية
ps aux | grep whatsapp_bot.py

# إيقاف العملية
kill <PID>
```

## الإعدادات

انسخ ملف `.env.example` إلى `.env` وعدل الإعدادات حسب احتياجاتك:

```bash
cp .env.example .env
nano .env
```

## ربط البوت بخادم SSH

يمكنك تشغيل البوت على خادم بعيد عبر SSH:

```bash
# الاتصال بالخادم
ssh username@your-server.com

# تشغيل البوت في جلسة screen
screen -S whatsapp-bot
python3 whatsapp_bot.py

# للخروج من screen مع ترك البوت يعمل
# اضغط Ctrl+A ثم D
```

## التحذيرات

⚠️ **هام**: هذا البوت يستخدم WhatsApp Web وقد يخالف شروط استخدام واتساب. استخدمه على مسؤوليتك الخاصة.

⚠️ **أمان**: لا تشارك ملف `.env` أو أي معلومات حساسة.

## المساهمة

مرحب بالمساهمات! يرجى فتح issue أو pull request.

## الترخيص

MIT License

