# 🔥 सभी मोबाइल में एक साथ डेटा सिंक करने का 2-मिनट सेटअप (Firebase Free Setup)

पहले डेटा सिर्फ एक ही फोन (`localStorage`) में सेव हो रहा था, इसलिए दूसरे फोन में पोस्ट नहीं दिखती थी।  
अब हमने **Google Firebase Cloud Firestore** जोड़ दिया है। बस एक बार नीचे दिए गए 4 स्टेप्स करके अपनी फ्री Firebase Key जोड़ दें:

---

### स्टेप 1: Firebase प्रोजेक्ट बनाएं (बिल्कुल फ्री)
1. ब्राउज़र में खोलें: **https://console.firebase.google.com**
2. अपने Gmail से लॉगिन करें और **"Create a project"** (या "Add project") दबाएं।
3. नाम लिखें: `up-driver-union` और Continue ➔ Continue ➔ Create project दबाएं।

---

### स्टेप 2: Firestore Database चालू करें
1. बाईं तरफ मेनू में **Build** ➔ **Firestore Database** पर क्लिक करें।
2. **"Create database"** दबाएं।
3. लोकेशन में **asia-south1 (Mumbai)** चुनें और Next करें।
4. **"Start in test mode"** चुनकर **Create** दबा दें।
   *(टेस्ट मोड से सभी ड्राइवर भाई बिना रुकावट तुरंत पोस्ट पढ़ व लिख पाएंगे।)*

---

### स्टेप 3: Web App की Config Key निकालें
1. बाईं तरफ ऊपर सेटिंग्स के गियर आइकॉन (⚙️) ➔ **Project settings** में जाएं।
2. नीचे स्क्रॉल करें और **"</>" (Web)** आइकॉन पर क्लिक करें।
3. ऐप का नाम लिखें `UP Driver App` और **Register app** दबाएं।
4. स्क्रीन पर `const firebaseConfig = { ... }` दिखेगा — बस उसके अंदर की 6 लाइनें कॉपी कर लें।

---

### स्टेप 4: प्रोजेक्ट में पेस्ट करें और नई APK बनाएं
1. फ़ाइल खोलें:  
   `C:\Users\v9919\.gemini\antigravity\scratch\driver-welfare-app\firebase-config.js`
2. उसमें अपनी 6 लाइनें (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`) पेस्ट करके सेव करें।
3. टर्मिनल में चलाएं:
   ```powershell
   Copy-Item "firebase-config.js" "www/firebase-config.js" -Force
   npx cap sync android
   ```
4. **Android Studio** में **`Generate APKs`** दबाएं।

बस! इसके बाद ऐप में सबसे ऊपर **🟢 लाइव क्लाउड (सभी मोबाइल जुड़े हैं)** लिखा आ जाएगा, और किसी भी एक फोन से शेयर की गई सूचना तुरंत पूरे यूपी के सभी मोबाइलों में दिखेगी!
