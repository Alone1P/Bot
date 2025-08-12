#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
بوت واتساب بسيط باستخدام Selenium
يمكن تشغيله من Termux أو أي بيئة Linux
"""

import time
import os
import json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.common.exceptions import TimeoutException, NoSuchElementException
import schedule
from datetime import datetime

class WhatsAppBot:
    def __init__(self, headless=True):
        """
        تهيئة بوت واتساب
        headless: تشغيل المتصفح في الخلفية (مناسب للخوادم)
        """
        self.driver = None
        self.headless = headless
        self.is_logged_in = False
        
    def setup_driver(self):
        """إعداد متصفح Chrome"""
        chrome_options = Options()
        
        if self.headless:
            chrome_options.add_argument("--headless")
        
        # إعدادات مناسبة لـ Termux
        chrome_options.add_argument("--no-sandbox")
        chrome_options.add_argument("--disable-dev-shm-usage")
        chrome_options.add_argument("--disable-gpu")
        chrome_options.add_argument("--remote-debugging-port=9222")
        chrome_options.add_argument("--user-data-dir=/tmp/chrome-user-data")
        
        # تعطيل الإشعارات
        prefs = {"profile.default_content_setting_values.notifications": 2}
        chrome_options.add_experimental_option("prefs", prefs)
        
        try:
            self.driver = webdriver.Chrome(options=chrome_options)
            self.driver.maximize_window()
            print("✅ تم إعداد المتصفح بنجاح")
            return True
        except Exception as e:
            print(f"❌ خطأ في إعداد المتصفح: {e}")
            return False
    
    def login_to_whatsapp(self):
        """تسجيل الدخول إلى واتساب ويب"""
        try:
            print("🔄 جاري تحميل واتساب ويب...")
            self.driver.get("https://web.whatsapp.com")
            
            if not self.headless:
                print("📱 يرجى مسح رمز QR من هاتفك للدخول")
                print("⏳ انتظار تسجيل الدخول...")
            
            # انتظار تحميل الصفحة الرئيسية
            WebDriverWait(self.driver, 60).until(
                EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='chat-list']"))
            )
            
            self.is_logged_in = True
            print("✅ تم تسجيل الدخول بنجاح!")
            return True
            
        except TimeoutException:
            print("❌ انتهت مهلة تسجيل الدخول")
            return False
        except Exception as e:
            print(f"❌ خطأ في تسجيل الدخول: {e}")
            return False
    
    def send_message(self, contact_name, message):
        """إرسال رسالة إلى جهة اتصال"""
        try:
            # البحث عن جهة الاتصال
            search_box = WebDriverWait(self.driver, 10).until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='chat-list-search']"))
            )
            search_box.clear()
            search_box.send_keys(contact_name)
            time.sleep(2)
            
            # النقر على جهة الاتصال
            contact = WebDriverWait(self.driver, 10).until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, f"[title='{contact_name}']"))
            )
            contact.click()
            time.sleep(1)
            
            # كتابة الرسالة
            message_box = WebDriverWait(self.driver, 10).until(
                EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='conversation-compose-box-input']"))
            )
            message_box.send_keys(message)
            
            # إرسال الرسالة
            send_button = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='send']")
            send_button.click()
            
            print(f"✅ تم إرسال الرسالة إلى {contact_name}: {message}")
            return True
            
        except Exception as e:
            print(f"❌ خطأ في إرسال الرسالة: {e}")
            return False
    
    def get_unread_messages(self):
        """الحصول على الرسائل غير المقروءة"""
        try:
            unread_chats = self.driver.find_elements(By.CSS_SELECTOR, "[data-testid='cell-frame-container'] [data-testid='unread-count']")
            unread_messages = []
            
            for chat in unread_chats:
                # النقر على المحادثة
                chat_container = chat.find_element(By.XPATH, "./ancestor::div[@data-testid='cell-frame-container']")
                chat_name = chat_container.find_element(By.CSS_SELECTOR, "[data-testid='cell-frame-title']").text
                chat_container.click()
                time.sleep(1)
                
                # قراءة الرسائل الجديدة
                messages = self.driver.find_elements(By.CSS_SELECTOR, "[data-testid='msg-container']")
                for msg in messages[-5:]:  # آخر 5 رسائل
                    try:
                        text = msg.find_element(By.CSS_SELECTOR, ".selectable-text").text
                        unread_messages.append({
                            'chat': chat_name,
                            'message': text,
                            'timestamp': datetime.now().isoformat()
                        })
                    except:
                        continue
            
            return unread_messages
            
        except Exception as e:
            print(f"❌ خطأ في قراءة الرسائل: {e}")
            return []
    
    def auto_reply(self, message_text, sender):
        """الرد التلقائي على الرسائل"""
        # قواعد الرد التلقائي البسيطة
        message_lower = message_text.lower()
        
        if "مرحبا" in message_lower or "السلام عليكم" in message_lower:
            return "وعليكم السلام! مرحباً بك 👋"
        elif "كيف حالك" in message_lower:
            return "الحمد لله، أنا بوت آلي. كيف يمكنني مساعدتك؟ 🤖"
        elif "شكرا" in message_lower:
            return "العفو! سعيد لمساعدتك 😊"
        elif "وقت" in message_lower or "ساعة" in message_lower:
            return f"الوقت الحالي: {datetime.now().strftime('%H:%M:%S')}"
        else:
            return "شكراً لرسالتك! سأرد عليك قريباً 📝"
    
    def run_bot(self):
        """تشغيل البوت الرئيسي"""
        if not self.setup_driver():
            return False
        
        if not self.login_to_whatsapp():
            return False
        
        print("🤖 البوت يعمل الآن...")
        print("📝 للخروج اضغط Ctrl+C")
        
        try:
            while True:
                # فحص الرسائل الجديدة كل 30 ثانية
                unread = self.get_unread_messages()
                
                for msg in unread:
                    reply = self.auto_reply(msg['message'], msg['chat'])
                    if reply:
                        self.send_message(msg['chat'], reply)
                        time.sleep(2)
                
                time.sleep(30)  # انتظار 30 ثانية
                
        except KeyboardInterrupt:
            print("\n🛑 تم إيقاف البوت")
        except Exception as e:
            print(f"❌ خطأ في تشغيل البوت: {e}")
        finally:
            if self.driver:
                self.driver.quit()
    
    def send_scheduled_message(self, contact, message):
        """إرسال رسالة مجدولة"""
        if self.is_logged_in:
            self.send_message(contact, message)
    
    def close(self):
        """إغلاق البوت"""
        if self.driver:
            self.driver.quit()

def main():
    """الدالة الرئيسية"""
    print("🚀 بدء تشغيل بوت واتساب")
    
    # إنشاء البوت
    bot = WhatsAppBot(headless=False)  # تغيير إلى True للتشغيل في الخلفية
    
    # تشغيل البوت
    bot.run_bot()

if __name__ == "__main__":
    main()

