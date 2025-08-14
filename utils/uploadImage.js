const axios = require('axios');
const fs = require('fs');

// مفتاح API الخاص بـ ImgBB (يجب على المستخدم الحصول عليه مجاناً)
// يمكن الحصول عليه من: https://api.imgbb.com/
const IMGBB_API_KEY = process.env.IMGBB_API_KEY || '6049c0a2b11eece372b69ebb8c84523d';

/**
 * رفع صورة إلى موقع ImgBB
 * @param {string} imagePath - مسار الصورة المحلية
 * @returns {Promise<string|null>} - رابط الصورة أو null في حالة الفشل
 */
async function uploadImage(imagePath) {
    try {
        // التحقق من وجود الملف
        if (!fs.existsSync(imagePath)) {
            console.error('❌ الملف غير موجود:', imagePath);
            return null;
        }

        // التحقق من وجود مفتاح API
        if (!IMGBB_API_KEY || IMGBB_API_KEY === 'YOUR_IMGBB_API_KEY_HERE') {
            console.error('❌ مفتاح ImgBB API غير محدد!');
            console.log('💡 احصل على مفتاح مجاني من: https://api.imgbb.com/');
            console.log('💡 ثم ضعه في متغير البيئة: IMGBB_API_KEY');
            return null;
        }

        // قراءة الصورة وتحويلها إلى base64
        const imageBuffer = fs.readFileSync(imagePath);
        const base64Image = imageBuffer.toString('base64');

        // إعداد البيانات للإرسال
        const formData = new URLSearchParams();
        formData.append('key', IMGBB_API_KEY);
        formData.append('image', base64Image);
        formData.append('expiration', '600'); // انتهاء الصلاحية بعد 10 دقائق

        // إرسال الطلب إلى ImgBB
        const response = await axios.post('https://api.imgbb.com/1/upload', formData, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            timeout: 30000 // مهلة زمنية 30 ثانية
        });

        // التحقق من نجاح الرفع
        if (response.data && response.data.success) {
            const imageUrl = response.data.data.url;
            console.log('✅ تم رفع الصورة بنجاح!');
            return imageUrl;
        } else {
            console.error('❌ فشل في رفع الصورة:', response.data);
            return null;
        }

    } catch (error) {
        console.error('❌ خطأ في رفع الصورة:', error.message);
        
        // في حالة فشل ImgBB، جرب خدمة بديلة
        return await uploadToAlternativeService(imagePath);
    }
}

/**
 * خدمة بديلة لرفع الصور (في حالة فشل ImgBB)
 * @param {string} imagePath - مسار الصورة المحلية
 * @returns {Promise<string|null>} - رابط الصورة أو null في حالة الفشل
 */
async function uploadToAlternativeService(imagePath) {
    try {
        console.log('🔄 جاري المحاولة مع خدمة بديلة...');
        
        // يمكن إضافة خدمات أخرى هنا مثل:
        // - Imgur API
        // - Postimages API
        // - أي خدمة رفع صور مجانية أخرى
        
        // مثال بسيط: استخدام خدمة مؤقتة
        // هذا مجرد مثال، يمكن تطويره حسب الحاجة
        
        console.log('⚠️ لم يتم تكوين خدمة بديلة بعد');
        return null;
        
    } catch (error) {
        console.error('❌ فشل في الخدمة البديلة:', error.message);
        return null;
    }
}

/**
 * التحقق من صحة رابط الصورة
 * @param {string} url - رابط الصورة
 * @returns {Promise<boolean>} - true إذا كان الرابط صالح
 */
async function validateImageUrl(url) {
    try {
        const response = await axios.head(url, { timeout: 5000 });
        return response.status === 200 && response.headers['content-type']?.startsWith('image/');
    } catch (error) {
        return false;
    }
}

module.exports = uploadImage;

