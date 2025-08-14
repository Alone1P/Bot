const fs = require('fs');
const path = require('path');

// صورة البوت الافتراضية
const BOT_IMAGE = 'https://i.ibb.co/H5vwMW7/212aca21df414fb8c9bcca368f361eeb.jpg';

// اسم البوت
const BOT_NAME = 'هـينـا ╎ 𝐇𝐢𝐧𝐚';

/**
 * قائمة الأوامر المتاحة
 */
const COMMANDS = {
    // أوامر أساسية
    'الاوامر': {
        description: 'عرض قائمة الأوامر',
        category: 'أساسي',
        emoji: '📋',
        aliases: ['menu', 'help', 'المساعدة']
    },
    'معلومات': {
        description: 'معلومات عن البوت',
        category: 'أساسي', 
        emoji: 'ℹ️',
        aliases: ['info', 'about']
    },
    'بنج': {
        description: 'اختبار سرعة استجابة البوت',
        category: 'أساسي',
        emoji: '🏓',
        aliases: ['ping']
    },
    
    // أوامر ترفيهية
    'نكتة': {
        description: 'إرسال نكتة عشوائية',
        category: 'ترفيه',
        emoji: '😂',
        aliases: ['joke']
    },
    'حكمة': {
        description: 'إرسال حكمة أو مقولة',
        category: 'ترفيه', 
        emoji: '💭',
        aliases: ['wisdom', 'quote']
    },
    'رقم_عشوائي': {
        description: 'توليد رقم عشوائي',
        category: 'ترفيه',
        emoji: '🎲',
        aliases: ['random']
    },
    
    // أوامر المجموعات
    'الكل': {
        description: 'منشن جميع أعضاء المجموعة',
        category: 'مجموعات',
        emoji: '👥',
        aliases: ['everyone', 'all']
    },
    'معلومات_المجموعة': {
        description: 'عرض معلومات المجموعة',
        category: 'مجموعات',
        emoji: '👥',
        aliases: ['groupinfo']
    },
    
    // أوامر المطور
    'اعادة_تشغيل': {
        description: 'إعادة تشغيل البوت',
        category: 'مطور',
        emoji: '🔄',
        aliases: ['restart'],
        ownerOnly: true
    },
    'احصائيات': {
        description: 'عرض إحصائيات البوت',
        category: 'مطور',
        emoji: '📊',
        aliases: ['stats'],
        ownerOnly: true
    }
};

/**
 * معالج الأوامر الرئيسي
 */
class CommandHandler {
    constructor(sock) {
        this.sock = sock;
        this.prefix = '.';
        this.ownerNumbers = []; // أرقام المطورين
        this.startTime = Date.now();
    }

    /**
     * إضافة رقم مطور
     */
    addOwner(number) {
        if (!this.ownerNumbers.includes(number)) {
            this.ownerNumbers.push(number);
        }
    }

    /**
     * التحقق من كون المستخدم مطور
     */
    isOwner(number) {
        return this.ownerNumbers.includes(number);
    }

    /**
     * معالجة الرسائل الواردة
     */
    async handleMessage(message) {
        try {
            const messageText = message.message?.conversation || 
                              message.message?.extendedTextMessage?.text || '';
            
            const sender = message.key.remoteJid;
            const senderNumber = sender.split('@')[0];
            const isGroup = sender.endsWith('@g.us');
            
            // التحقق من وجود البادئة
            if (!messageText.startsWith(this.prefix)) {
                return;
            }

            // استخراج الأمر والمعاملات
            const args = messageText.slice(this.prefix.length).trim().split(' ');
            const command = args[0].toLowerCase();
            const params = args.slice(1);

            console.log(`📨 أمر جديد: ${command} من ${senderNumber}`);

            // البحث عن الأمر أو الاختصار
            const commandData = this.findCommand(command);
            if (!commandData) {
                await this.sendUnknownCommand(sender);
                return;
            }

            // التحقق من صلاحيات المطور
            if (commandData.ownerOnly && !this.isOwner(senderNumber)) {
                await this.sendNoPermission(sender);
                return;
            }

            // تنفيذ الأمر
            await this.executeCommand(commandData.name, sender, params, isGroup, message);

        } catch (error) {
            console.error('❌ خطأ في معالجة الأمر:', error);
        }
    }

    /**
     * البحث عن أمر بالاسم أو الاختصار
     */
    findCommand(input) {
        for (const [name, data] of Object.entries(COMMANDS)) {
            if (name === input || (data.aliases && data.aliases.includes(input))) {
                return { name, ...data };
            }
        }
        return null;
    }

    /**
     * تنفيذ الأمر
     */
    async executeCommand(command, sender, params, isGroup, originalMessage) {
        switch (command) {
            case 'الاوامر':
                await this.sendCommandList(sender);
                break;
                
            case 'معلومات':
                await this.sendBotInfo(sender);
                break;
                
            case 'بنج':
                await this.sendPing(sender);
                break;
                
            case 'نكتة':
                await this.sendJoke(sender);
                break;
                
            case 'حكمة':
                await this.sendWisdom(sender);
                break;
                
            case 'رقم_عشوائي':
                await this.sendRandomNumber(sender, params);
                break;
                
            case 'الكل':
                if (isGroup) {
                    await this.mentionAll(sender, originalMessage);
                } else {
                    await this.sendGroupOnlyCommand(sender);
                }
                break;
                
            case 'معلومات_المجموعة':
                if (isGroup) {
                    await this.sendGroupInfo(sender);
                } else {
                    await this.sendGroupOnlyCommand(sender);
                }
                break;
                
            case 'اعادة_تشغيل':
                await this.restartBot(sender);
                break;
                
            case 'احصائيات':
                await this.sendStats(sender);
                break;
                
            default:
                await this.sendUnknownCommand(sender);
        }
    }

    /**
     * إرسال رسالة ترحيب مع صورة
     */
    async sendWelcomeMessage(sender, userName = 'المستخدم') {
        const welcomeText = `˼👋┊اهلـا بـك˹ ⟣⊰ 『 @${userName} 』

˼🤖┊اسـمـي˹ ⟣⊰ 『 ${BOT_NAME} 』

─ الـبوت يدعـم الـاوامـࢪ بالـعربـي والانجـليـزي

📋 اكتب ${this.prefix}الاوامر أو ${this.prefix}Menu لعرض القائمة

🔥 مطور البوت: Manus Team`;

        await this.sock.sendMessage(sender, {
            image: { url: BOT_IMAGE },
            caption: welcomeText
        });
    }

    /**
     * إرسال قائمة الأوامر
     */
    async sendCommandList(sender) {
        const categories = {};
        
        // تجميع الأوامر حسب الفئة
        for (const [name, data] of Object.entries(COMMANDS)) {
            if (!categories[data.category]) {
                categories[data.category] = [];
            }
            categories[data.category].push({ name, ...data });
        }

        let commandText = `╭─────────────────⊰
│ 📋 قـائـمـة الأوامـر
│ 🤖 ${BOT_NAME}
╰─────────────────⊰\n\n`;

        for (const [category, commands] of Object.entries(categories)) {
            commandText += `╭─ 『 ${category} 』\n`;
            for (const cmd of commands) {
                const aliases = cmd.aliases ? ` (${cmd.aliases.join(', ')})` : '';
                commandText += `│ ${cmd.emoji} ${this.prefix}${cmd.name}${aliases}\n│   └ ${cmd.description}\n`;
            }
            commandText += `╰─────────────────⊰\n\n`;
        }

        commandText += `💡 استخدم ${this.prefix} قبل كل أمر\n`;
        commandText += `🔥 المطور: Manus Team`;

        await this.sock.sendMessage(sender, {
            image: { url: BOT_IMAGE },
            caption: commandText
        });
    }

    /**
     * إرسال معلومات البوت
     */
    async sendBotInfo(sender) {
        const uptime = this.formatUptime(Date.now() - this.startTime);
        
        const infoText = `╭─────────────────⊰
│ ℹ️ معلومات البوت
╰─────────────────⊰

🤖 الاسم: ${BOT_NAME}
📱 النوع: بوت واتساب للـ Termux
⚡ وقت التشغيل: ${uptime}
🔧 المطور: Manus Team
📋 عدد الأوامر: ${Object.keys(COMMANDS).length}

🌟 مميزات البوت:
• يعمل على Termux بدون كمبيوتر
• رفع QR Code تلقائياً للإنترنت
• نظام أوامر متقدم
• ردود تفاعلية

💡 للمساعدة: ${this.prefix}الاوامر`;

        await this.sock.sendMessage(sender, {
            image: { url: BOT_IMAGE },
            caption: infoText
        });
    }

    /**
     * اختبار البنج
     */
    async sendPing(sender) {
        const start = Date.now();
        await this.sock.sendMessage(sender, { text: '🏓 جاري قياس السرعة...' });
        const end = Date.now();
        const ping = end - start;

        await this.sock.sendMessage(sender, {
            text: `🏓 بونج!\n⚡ السرعة: ${ping}ms\n✅ البوت يعمل بشكل طبيعي`
        });
    }

    /**
     * إرسال نكتة
     */
    async sendJoke(sender) {
        const jokes = [
            '😂 ليه الكمبيوتر راح للدكتور؟\nعشان عنده فيروس! 🦠',
            '🤣 إيه الفرق بين البرمجة والسحر؟\nفي السحر بتقول كلمة واحدة ويحصل معجزة، في البرمجة بتكتب ألف سطر ومش بيحصل حاجة! 💻',
            '😄 مبرمج دخل مطعم وطلب طعام\nالنادل قاله: "عايز إيه؟"\nقاله: "أي حاجة، بس مش null!" 🍽️'
        ];
        
        const randomJoke = jokes[Math.floor(Math.random() * jokes.length)];
        await this.sock.sendMessage(sender, { text: randomJoke });
    }

    /**
     * إرسال حكمة
     */
    async sendWisdom(sender) {
        const wisdoms = [
            '💭 "البرمجة ليست مجرد كتابة كود، بل حل مشاكل بطريقة إبداعية"',
            '🌟 "الخطأ الوحيد هو عدم المحاولة"',
            '🚀 "كل خبير كان مبتدئاً في يوم من الأيام"',
            '💡 "التعلم رحلة، وليس وجهة"'
        ];
        
        const randomWisdom = wisdoms[Math.floor(Math.random() * wisdoms.length)];
        await this.sock.sendMessage(sender, { text: randomWisdom });
    }

    /**
     * توليد رقم عشوائي
     */
    async sendRandomNumber(sender, params) {
        let min = 1, max = 100;
        
        if (params.length >= 2) {
            min = parseInt(params[0]) || 1;
            max = parseInt(params[1]) || 100;
        } else if (params.length === 1) {
            max = parseInt(params[0]) || 100;
        }

        const randomNum = Math.floor(Math.random() * (max - min + 1)) + min;
        await this.sock.sendMessage(sender, {
            text: `🎲 الرقم العشوائي بين ${min} و ${max} هو: *${randomNum}*`
        });
    }

    /**
     * منشن جميع الأعضاء
     */
    async mentionAll(sender, originalMessage) {
        try {
            const groupMetadata = await this.sock.groupMetadata(sender);
            const participants = groupMetadata.participants;
            
            let mentionText = '👥 منشن جماعي:\n\n';
            const mentions = [];
            
            participants.forEach((participant, index) => {
                mentionText += `${index + 1}. @${participant.id.split('@')[0]}\n`;
                mentions.push(participant.id);
            });
            
            await this.sock.sendMessage(sender, {
                text: mentionText,
                mentions: mentions
            });
        } catch (error) {
            await this.sock.sendMessage(sender, {
                text: '❌ حدث خطأ في جلب قائمة الأعضاء'
            });
        }
    }

    /**
     * معلومات المجموعة
     */
    async sendGroupInfo(sender) {
        try {
            const groupMetadata = await this.sock.groupMetadata(sender);
            
            const infoText = `╭─────────────────⊰
│ 👥 معلومات المجموعة
╰─────────────────⊰

📝 الاسم: ${groupMetadata.subject}
👤 المنشئ: @${groupMetadata.owner.split('@')[0]}
👥 عدد الأعضاء: ${groupMetadata.participants.length}
📅 تاريخ الإنشاء: ${new Date(groupMetadata.creation * 1000).toLocaleDateString('ar-EG')}
🔒 الوصف: ${groupMetadata.desc || 'لا يوجد وصف'}`;

            await this.sock.sendMessage(sender, {
                text: infoText,
                mentions: [groupMetadata.owner]
            });
        } catch (error) {
            await this.sock.sendMessage(sender, {
                text: '❌ حدث خطأ في جلب معلومات المجموعة'
            });
        }
    }

    /**
     * إعادة تشغيل البوت
     */
    async restartBot(sender) {
        await this.sock.sendMessage(sender, {
            text: '🔄 جاري إعادة تشغيل البوت...'
        });
        
        setTimeout(() => {
            process.exit(0);
        }, 2000);
    }

    /**
     * إحصائيات البوت
     */
    async sendStats(sender) {
        const uptime = this.formatUptime(Date.now() - this.startTime);
        const memoryUsage = process.memoryUsage();
        
        const statsText = `╭─────────────────⊰
│ 📊 إحصائيات البوت
╰─────────────────⊰

⚡ وقت التشغيل: ${uptime}
💾 استخدام الذاكرة: ${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB
🔧 إصدار Node.js: ${process.version}
📱 النظام: ${process.platform}
👥 المطورين: ${this.ownerNumbers.length}
📋 الأوامر المتاحة: ${Object.keys(COMMANDS).length}`;

        await this.sock.sendMessage(sender, { text: statsText });
    }

    /**
     * رسالة أمر غير معروف
     */
    async sendUnknownCommand(sender) {
        await this.sock.sendMessage(sender, {
            text: `❌ أمر غير معروف!\n💡 اكتب ${this.prefix}الاوامر لعرض القائمة`
        });
    }

    /**
     * رسالة عدم وجود صلاحية
     */
    async sendNoPermission(sender) {
        await this.sock.sendMessage(sender, {
            text: '🚫 ليس لديك صلاحية لاستخدام هذا الأمر!'
        });
    }

    /**
     * رسالة أمر خاص بالمجموعات
     */
    async sendGroupOnlyCommand(sender) {
        await this.sock.sendMessage(sender, {
            text: '👥 هذا الأمر يعمل في المجموعات فقط!'
        });
    }

    /**
     * تنسيق وقت التشغيل
     */
    formatUptime(ms) {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}د ${hours % 24}س ${minutes % 60}ق`;
        if (hours > 0) return `${hours}س ${minutes % 60}ق`;
        if (minutes > 0) return `${minutes}ق ${seconds % 60}ث`;
        return `${seconds}ث`;
    }
}

module.exports = { CommandHandler, COMMANDS, BOT_NAME, BOT_IMAGE };

