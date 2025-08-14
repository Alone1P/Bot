const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@adiwajshing/baileys');
const { Boom } = require('@hapi/boom');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const uploadImage = require('./utils/uploadImage');
const { CommandHandler } = require('./utils/commands');

// مسار ملف الجلسة
const SESSION_PATH = './session';

// متغير لحفظ معالج الأوامر
let commandHandler;

async function startBot() {
    console.log('🚀 بدء تشغيل بوت واتساب...');
    
    try {
        // إعداد نظام المصادقة
        const { state, saveCreds } = await useMultiFileAuthState(SESSION_PATH);
        
        // إنشاء اتصال واتساب
        const sock = makeWASocket({
            auth: state,
            printQRInTerminal: false, // منع طباعة QR في الكونسول
            logger: {
                level: 'silent' // تقليل الرسائل في الكونسول
            }
        });

        // إنشاء معالج الأوامر
        commandHandler = new CommandHandler(sock);
        
        // إضافة أرقام المطورين (يمكن تعديلها)
        // commandHandler.addOwner('201234567890'); // ضع رقمك هنا
        
        // حفظ بيانات المصادقة عند التحديث
        sock.ev.on('creds.update', saveCreds);
        
        // التعامل مع تحديثات الاتصال
        sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect, qr } = update;
            
            if (qr) {
                console.log('📱 تم توليد QR Code جديد...');
                await handleQRCode(qr);
            }
            
            if (connection === 'close') {
                const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
                console.log('❌ انقطع الاتصال:', lastDisconnect?.error, '، إعادة الاتصال:', shouldReconnect);
                
                if (shouldReconnect) {
                    startBot(); // إعادة تشغيل البوت
                }
            } else if (connection === 'open') {
                console.log('✅ تم الاتصال بواتساب بنجاح!');
                console.log('🤖 البوت جاهز للاستخدام');
                console.log('📋 الأوامر المتاحة: .الاوامر أو .menu');
            }
        });
        
        // التعامل مع الرسائل الواردة
        sock.ev.on('messages.upsert', async (m) => {
            const message = m.messages[0];
            if (!message.key.fromMe && m.type === 'notify') {
                const messageText = message.message?.conversation || 
                                 message.message?.extendedTextMessage?.text || '';
                
                console.log('📨 رسالة جديدة من:', message.key.remoteJid);
                
                // التحقق من الأوامر
                if (messageText.startsWith('.')) {
                    await commandHandler.handleMessage(message);
                } else {
                    // ردود تلقائية للرسائل العادية
                    await handleNormalMessage(sock, message, messageText);
                }
            }
        });

        // التعامل مع انضمام أعضاء جدد للمجموعات
        sock.ev.on('group-participants.update', async (update) => {
            if (update.action === 'add') {
                const groupId = update.id;
                const newMembers = update.participants;
                
                for (const member of newMembers) {
                    const userName = member.split('@')[0];
                    await commandHandler.sendWelcomeMessage(groupId, userName);
                }
            }
        });
        
    } catch (error) {
        console.error('❌ خطأ في تشغيل البوت:', error);
    }
}

// التعامل مع الرسائل العادية (غير الأوامر)
async function handleNormalMessage(sock, message, messageText) {
    const sender = message.key.remoteJid;
    const lowerText = messageText.toLowerCase();
    
    // ردود تلقائية للتحيات
    if (lowerText.includes('السلام عليكم') || lowerText.includes('مرحبا') || lowerText.includes('هاي')) {
        const userName = sender.split('@')[0];
        await commandHandler.sendWelcomeMessage(sender, userName);
    }
    // رد على الشكر
    else if (lowerText.includes('شكرا') || lowerText.includes('thanks')) {
        await sock.sendMessage(sender, {
            text: '🤗 العفو! أنا هنا لمساعدتك\n💡 اكتب .الاوامر لرؤية ما يمكنني فعله'
        });
    }
    // رد على الاستفسار عن البوت
    else if (lowerText.includes('بوت') || lowerText.includes('روبوت')) {
        await sock.sendMessage(sender, {
            text: '🤖 نعم، أنا بوت واتساب ذكي!\n📱 أعمل على Termux بدون كمبيوتر\n📋 اكتب .الاوامر لرؤية قائمة الأوامر'
        });
    }
}

// دالة التعامل مع QR Code
async function handleQRCode(qrData) {
    try {
        console.log('🔄 جاري تحويل QR Code إلى صورة...');
        
        // تحويل QR إلى صورة PNG
        const qrImageBuffer = await QRCode.toBuffer(qrData, {
            type: 'png',
            width: 300,
            margin: 2
        });
        
        // حفظ الصورة مؤقتاً
        const tempImagePath = path.join(__dirname, 'temp_qr.png');
        fs.writeFileSync(tempImagePath, qrImageBuffer);
        
        console.log('📤 جاري رفع QR Code إلى الإنترنت...');
        
        // رفع الصورة إلى ImgBB
        const imageUrl = await uploadImage(tempImagePath);
        
        if (imageUrl) {
            console.log('\n🎯 ═══════════════════════════════════════');
            console.log('📱 افتح الرابط التالي في متصفح الموبايل:');
            console.log('🔗', imageUrl);
            console.log('📷 ثم امسح QR Code بكاميرا واتساب');
            console.log('⚡ (الأجهزة المرتبطة > ربط جهاز)');
            console.log('═══════════════════════════════════════\n');
        } else {
            console.log('❌ فشل في رفع الصورة، سيتم عرض QR في الكونسول...');
            console.log(qrData);
        }
        
        // حذف الملف المؤقت
        if (fs.existsSync(tempImagePath)) {
            fs.unlinkSync(tempImagePath);
        }
        
    } catch (error) {
        console.error('❌ خطأ في معالجة QR Code:', error);
        console.log('📱 QR Code (نسخ احتياطي):');
        console.log(qrData);
    }
}

// بدء تشغيل البوت
console.log('🌟 مرحباً بك في بوت واتساب للـ Termux');
console.log('📱 تأكد من اتصالك بالإنترنت...');
console.log('🔧 المطور: Manus Team\n');

startBot().catch(console.error);

