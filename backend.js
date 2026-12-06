// Real-Time Cloud Sync Engine (Firebase Firestore + Local Fallback)
// ऑल उत्तर प्रदेश ड्राइवर वेलफेयर एसोसिएशन

window.APP_VERSION = '2.3.0';
window.APP_VERSION_CODE = 6;
window.DEFAULT_ADMIN_PIN = '7623';

const DEFAULT_POSTS = [
  {
    id: 'demo-1',
    author: "विशाल चौहान",
    authorPhone: "9450000001",
    badge: "सत्यापित ड्राइवर",
    district: "बलिया",
    time: "15 मिनट पहले",
    category: "जाम / ट्रैफिक अलर्ट",
    categoryColor: "bg-amber-100 text-amber-800",
    content: "बलिया से गाजीपुर रोड पर कटहल नाला पुल के पास नहर किनारे काम चल रहा है, 1 लेन बंद है। बड़ी गाड़ियों वाले भाई थोड़ा देख कर निकलें।",
    likes: 24,
    comments: 6,
    hasAudio: true,
    createdAtMs: Date.now() - 15 * 60 * 1000
  },
  {
    id: 'demo-2',
    author: "मुकेश कुमार",
    authorPhone: "9450000002",
    badge: "सत्यापित ड्राइवर",
    district: "वाराणसी",
    time: "1 घंटे पहले",
    category: "आरटीओ चेकिंग",
    categoryColor: "bg-blue-100 text-blue-800",
    content: "वाराणसी रिंग रोड पर RTO फ्लाइंग स्क्वाड खड़ी है। सभी भाई अपनी गाड़ी के सारे कागज़ात और डिजीलॉकर रेडी रखें। कोई परेशानी हो तो यूनियन कार्ड दिखाएं।",
    likes: 58,
    comments: 12,
    hasAudio: false,
    createdAtMs: Date.now() - 60 * 60 * 1000
  }
];

class CloudBackendManager {
  constructor() {
    this.storageKey = 'UP_DRIVER_ASSOCIATION_DATA_V3';
    this.profileKey = 'UP_DRIVER_CURRENT_USER_V1';
    this.deviceIdKey = 'UP_DRIVER_DEVICE_ID_V1';
    this.adminPinKey = 'UP_DRIVER_ADMIN_PIN_V1';
    this.db = null;
    this.isCloudConnected = false;
    this.currentAdminPin = localStorage.getItem(this.adminPinKey) || window.DEFAULT_ADMIN_PIN;
    this.initLocalData();
    this.initFirebase();
  }

  getDeviceId() {
    let id = localStorage.getItem(this.deviceIdKey);
    if (!id) {
      id = 'dev-' + Math.random().toString(36).substring(2, 10) + '-' + Date.now().toString(36);
      localStorage.setItem(this.deviceIdKey, id);
    }
    return id;
  }

  getCurrentDriver() {
    try {
      const raw = localStorage.getItem(this.profileKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  async saveCurrentDriver(profile) {
    const cleanProfile = {
      name: (profile.name || '').trim(),
      phone: (profile.phone || '').trim(),
      dl: (profile.dl || '').trim().toUpperCase(),
      blood: profile.blood || 'O +ve',
      district: profile.district || 'बलिया',
      vehicleType: profile.vehicleType || 'कमर्शियल ट्रक',
      photo: profile.photo || '',
      memberNo: profile.memberNo || `UP-${(profile.district || 'UP').substring(0, 3).toUpperCase()}-2026/${Math.floor(100 + Math.random() * 900)}`,
      status: profile.status || 'pending',
      deviceId: this.getDeviceId(),
      updatedAtMs: Date.now()
    };

    localStorage.setItem(this.profileKey, JSON.stringify(cleanProfile));

    if (this.isCloudConnected && this.db && cleanProfile.phone) {
      try {
        await this.db.collection('drivers').doc(cleanProfile.phone).set(cleanProfile, { merge: true });
      } catch (err) {
        console.error('Driver cloud profile save failed:', err);
      }
    }
    return cleanProfile;
  }

  clearCurrentDriver() {
    localStorage.removeItem(this.profileKey);
  }

  async fetchDriverByPhone(phone) {
    if (this.isCloudConnected && this.db && phone) {
      try {
        const memberDoc = await this.db.collection('members').doc(phone).get();
        if (memberDoc.exists) {
          return { ...memberDoc.data(), status: 'approved' };
        }
        const driverDoc = await this.db.collection('drivers').doc(phone).get();
        if (driverDoc.exists) {
          return driverDoc.data();
        }
      } catch (e) {
        console.error('Driver lookup error:', e);
      }
    }
    return null;
  }

  initFirebase() {
    try {
      const cfg = window.UP_DRIVER_FIREBASE_CONFIG;
      const hasValidConfig =
        cfg &&
        cfg.apiKey &&
        !cfg.apiKey.startsWith('PASTE_YOUR_') &&
        !cfg.apiKey.startsWith('AIzaSyDEMO_') &&
        cfg.projectId &&
        !cfg.projectId.startsWith('PASTE_YOUR_');

      if (hasValidConfig && typeof firebase !== 'undefined') {
        if (!firebase.apps.length) {
          firebase.initializeApp(cfg);
        }
        this.db = firebase.firestore();
        try {
          this.db.settings({
            experimentalAutoDetectLongPolling: true,
            merge: true
          });
        } catch (settingsErr) {
          console.warn('Firestore settings warning:', settingsErr);
        }
        this.isCloudConnected = true;
      }
    } catch (err) {
      console.error('Firebase init failed, falling back to Local Mode:', err);
      this.isCloudConnected = false;
    }
  }

  initLocalData() {
    if (!localStorage.getItem(this.storageKey)) {
      const defaultState = {
        posts: DEFAULT_POSTS,
        members: [],
        pendingApplications: [],
        sosAlerts: []
      };
      localStorage.setItem(this.storageKey, JSON.stringify(defaultState));
    }
  }

  getData() {
    return JSON.parse(localStorage.getItem(this.storageKey));
  }

  saveData(data) {
    localStorage.setItem(this.storageKey, JSON.stringify(data));
  }

  formatRelativeTime(ms) {
    if (!ms) return 'अभी-अभी';
    const diffSec = Math.floor((Date.now() - ms) / 1000);
    if (diffSec < 60) return 'अभी-अभी';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} मिनट पहले`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} घंटे पहले`;
    return new Date(ms).toLocaleDateString('hi-IN');
  }

  // ================= REAL-TIME POSTS =================
  async fetchPostsOnce() {
    if (this.isCloudConnected && this.db) {
      const snapshot = await this.db
        .collection('posts')
        .orderBy('createdAtMs', 'desc')
        .limit(80)
        .get({ source: 'server' });
      const cloudPosts = [];
      snapshot.forEach((doc) => {
        const d = doc.data();
        cloudPosts.push({
          id: doc.id,
          ...d,
          time: this.formatRelativeTime(d.createdAtMs)
        });
      });
      return cloudPosts;
    }
    return this.getData().posts || DEFAULT_POSTS;
  }

  subscribePosts(callback) {
    if (this.isCloudConnected && this.db) {
      return this.db
        .collection('posts')
        .orderBy('createdAtMs', 'desc')
        .limit(80)
        .onSnapshot(
          (snapshot) => {
            const cloudPosts = [];
            snapshot.forEach((doc) => {
              const d = doc.data();
              cloudPosts.push({
                id: doc.id,
                ...d,
                time: this.formatRelativeTime(d.createdAtMs)
              });
            });
            callback(cloudPosts);
          },
          (err) => {
            console.error('Posts snapshot error:', err);
            callback(this.getData().posts || DEFAULT_POSTS);
          }
        );
    }

    callback(this.getData().posts || DEFAULT_POSTS);
    return () => {};
  }

  async createPost(postInput) {
    const driver = this.getCurrentDriver();
    const newPost = {
      author: postInput.author || (driver ? driver.name : 'ड्राइवर साथी'),
      authorPhone: driver ? driver.phone : '',
      authorDeviceId: this.getDeviceId(),
      badge: driver && driver.status === 'approved' ? 'सत्यापित सदस्य' : 'यूनियन साथी',
      district: postInput.district,
      category: postInput.category,
      categoryColor: postInput.categoryColor || 'bg-amber-100 text-amber-800',
      content: postInput.content,
      likes: 1,
      comments: 0,
      hasAudio: false,
      createdAtMs: Date.now()
    };

    if (this.isCloudConnected && this.db) {
      const ref = await this.db.collection('posts').add(newPost);
      return { id: ref.id, ...newPost, time: 'अभी-अभी' };
    }

    const data = this.getData();
    const localPost = { id: 'local-' + Date.now(), ...newPost, time: 'अभी-अभी' };
    data.posts = [localPost, ...(data.posts || DEFAULT_POSTS)];
    this.saveData(data);
    return localPost;
  }

  async deletePost(postId, isAdmin = false) {
    const driver = this.getCurrentDriver();
    const myPhone = driver ? driver.phone : '';
    const myDeviceId = this.getDeviceId();

    if (this.isCloudConnected && this.db && !String(postId).startsWith('demo-') && !String(postId).startsWith('local-')) {
      const docRef = this.db.collection('posts').doc(String(postId));
      const snap = await docRef.get();
      if (!snap.exists) return false;
      const post = snap.data();

      const isOwner =
        (myPhone && post.authorPhone && post.authorPhone === myPhone) ||
        (myDeviceId && post.authorDeviceId && post.authorDeviceId === myDeviceId);

      if (!isAdmin && !isOwner) {
        throw new Error('PERMISSION_DENIED');
      }
      await docRef.delete();
      return true;
    }

    const data = this.getData();
    const target = (data.posts || []).find((p) => String(p.id) === String(postId));
    if (!target) return false;
    const isOwner =
      (myPhone && target.authorPhone && target.authorPhone === myPhone) ||
      (myDeviceId && target.authorDeviceId && target.authorDeviceId === myDeviceId);
    if (!isAdmin && !isOwner) {
      throw new Error('PERMISSION_DENIED');
    }
    data.posts = (data.posts || []).filter((p) => String(p.id) !== String(postId));
    this.saveData(data);
    return true;
  }

  async likePost(postId) {
    if (this.isCloudConnected && this.db && !String(postId).startsWith('demo-') && !String(postId).startsWith('local-')) {
      await this.db
        .collection('posts')
        .doc(String(postId))
        .update({
          likes: firebase.firestore.FieldValue.increment(1)
        });
      return;
    }

    const data = this.getData();
    const target = (data.posts || []).find((p) => String(p.id) === String(postId));
    if (target) {
      target.likes = (target.likes || 0) + 1;
      this.saveData(data);
    }
  }

  // ================= DRIVER REGISTRATION & ADMIN =================
  subscribeApplications(callback) {
    if (this.isCloudConnected && this.db) {
      return this.db
        .collection('applications')
        .orderBy('createdAtMs', 'desc')
        .onSnapshot(
          (snapshot) => {
            const apps = [];
            snapshot.forEach((doc) => {
              apps.push({ id: doc.id, ...doc.data() });
            });
            callback(apps);
          },
          (err) => {
            console.error('Applications snapshot error:', err);
            callback(this.getData().pendingApplications || []);
          }
        );
    }

    callback(this.getData().pendingApplications || []);
    return () => {};
  }

  async registerDriver(driverData) {
    const newReq = {
      reqCode: `REQ-${(driverData.district || 'UP').substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      name: driverData.name,
      phone: driverData.phone,
      dl: driverData.dl,
      blood: driverData.blood,
      district: driverData.district,
      vehicleType: driverData.vehicleType || 'कमर्शियल वाहन',
      photo: driverData.photo || '',
      applyDate: new Date().toLocaleString('hi-IN'),
      createdAtMs: Date.now()
    };

    if (this.isCloudConnected && this.db) {
      const ref = await this.db.collection('applications').add(newReq);
      return { id: ref.id, ...newReq };
    }

    const data = this.getData();
    const localReq = { id: newReq.reqCode, ...newReq };
    data.pendingApplications.unshift(localReq);
    this.saveData(data);
    return localReq;
  }

  async approveMember(reqId, applicantObj = null) {
    if (this.isCloudConnected && this.db) {
      const appDoc = await this.db.collection('applications').doc(String(reqId)).get();
      const applicant = appDoc.exists ? appDoc.data() : applicantObj;
      if (!applicant) return null;

      const memberNo = `UP-${(applicant.district || 'UP').substring(0, 3).toUpperCase()}-2026/${Math.floor(100 + Math.random() * 900)}`;
      const newMember = {
        id: memberNo,
        memberNo: memberNo,
        name: applicant.name,
        phone: applicant.phone,
        dl: applicant.dl,
        blood: applicant.blood,
        district: applicant.district,
        photo: applicant.photo || '',
        status: 'approved',
        joinedDate: new Date().toISOString().split('T')[0],
        validTill: '2027-03-31',
        vehicleType: applicant.vehicleType,
        createdAtMs: Date.now()
      };

      await this.db.collection('members').doc(applicant.phone).set(newMember);
      await this.db.collection('drivers').doc(applicant.phone).set(newMember, { merge: true });
      await this.db.collection('applications').doc(String(reqId)).delete();
      return newMember;
    }

    const data = this.getData();
    const index = data.pendingApplications.findIndex((a) => String(a.id) === String(reqId));
    if (index !== -1) {
      const applicant = data.pendingApplications[index];
      const memberNo = `UP-${(applicant.district || 'UP').substring(0, 3).toUpperCase()}-2026/${Math.floor(100 + Math.random() * 900)}`;
      const newMember = {
        id: memberNo,
        memberNo: memberNo,
        name: applicant.name,
        phone: applicant.phone,
        dl: applicant.dl,
        blood: applicant.blood,
        district: applicant.district,
        photo: applicant.photo || '',
        status: 'approved',
        joinedDate: new Date().toISOString().split('T')[0],
        validTill: '2027-03-31',
        vehicleType: applicant.vehicleType,
        createdAtMs: Date.now()
      };
      data.members.push(newMember);
      data.pendingApplications.splice(index, 1);
      this.saveData(data);
      return newMember;
    }
    return null;
  }

  async rejectMember(reqId) {
    if (this.isCloudConnected && this.db) {
      await this.db.collection('applications').doc(String(reqId)).delete();
      return;
    }

    const data = this.getData();
    data.pendingApplications = data.pendingApplications.filter((a) => String(a.id) !== String(reqId));
    this.saveData(data);
  }

  // ================= APPROVED MEMBERS LIST & DELETE =================
  subscribeApprovedMembers(callback) {
    if (this.isCloudConnected && this.db) {
      return this.db
        .collection('members')
        .orderBy('createdAtMs', 'desc')
        .onSnapshot(
          (snapshot) => {
            const members = [];
            snapshot.forEach((doc) => {
              members.push({ docId: doc.id, ...doc.data() });
            });
            callback(members);
          },
          (err) => {
            console.error('Approved members snapshot error:', err);
            callback(this.getData().members || []);
          }
        );
    }

    callback(this.getData().members || []);
    return () => {};
  }

  async deleteApprovedMember(docId, phone = '') {
    if (this.isCloudConnected && this.db) {
      await this.db.collection('members').doc(String(docId)).delete();
      const targetPhone = phone || String(docId);
      if (targetPhone) {
        try {
          await this.db.collection('drivers').doc(String(targetPhone)).set(
            { status: 'revoked', memberNo: '--', updatedAtMs: Date.now() },
            { merge: true }
          );
        } catch (e) {
          console.warn('Driver status update after member deletion:', e);
        }
      }
    }

    const data = this.getData();
    data.members = (data.members || []).filter(
      (m) => String(m.docId || m.phone || m.id) !== String(docId)
    );
    this.saveData(data);

    const current = this.getCurrentDriver();
    if (current && (current.phone === phone || current.phone === docId)) {
      current.status = 'revoked';
      current.memberNo = '--';
      localStorage.setItem(this.profileKey, JSON.stringify(current));
    }
    return true;
  }

  subscribeMyMembership(phone, callback) {
    if (this.isCloudConnected && this.db && phone) {
      return this.db
        .collection('members')
        .doc(String(phone))
        .onSnapshot(
          (doc) => {
            if (doc.exists) {
              callback({ exists: true, data: doc.data() });
            } else {
              callback({ exists: false, data: null });
            }
          },
          (err) => console.error('My membership snapshot error:', err)
        );
    }
    return () => {};
  }

  // ================= SOS ALERTS =================
  subscribeSOS(callback) {
    if (this.isCloudConnected && this.db) {
      return this.db
        .collection('sos_alerts')
        .orderBy('createdAtMs', 'desc')
        .limit(10)
        .onSnapshot(
          (snapshot) => {
            const alerts = [];
            snapshot.forEach((doc) => alerts.push({ id: doc.id, ...doc.data() }));
            callback(alerts);
          },
          (err) => {
            console.error('SOS snapshot error:', err);
            callback(this.getData().sosAlerts || []);
          }
        );
    }

    callback(this.getData().sosAlerts || []);
    return () => {};
  }

  async logSOS(sosEvent) {
    const driver = this.getCurrentDriver();
    const payload = {
      driver: driver ? `${driver.name} (${driver.phone})` : (sosEvent.driver || 'ड्राइवर साथी'),
      district: driver ? driver.district : '',
      location: sosEvent.location,
      timestamp: new Date().toLocaleString('hi-IN'),
      createdAtMs: Date.now()
    };

    if (this.isCloudConnected && this.db) {
      await this.db.collection('sos_alerts').add(payload);
      return;
    }

    const data = this.getData();
    data.sosAlerts.unshift(payload);
    this.saveData(data);
  }

  // ================= OTA APP UPDATE & LIVE WEB SYNC =================
  subscribeAppUpdate(callback) {
    if (this.isCloudConnected && this.db) {
      return this.db
        .collection('app_config')
        .doc('update_info')
        .onSnapshot(
          (doc) => {
            if (doc.exists) {
              callback(doc.data());
            }
          },
          (err) => console.error('Update config error:', err)
        );
    }
    return () => {};
  }

  async publishAppUpdate(updateData) {
    const payload = {
      versionCode: Number(updateData.versionCode) || window.APP_VERSION_CODE + 1,
      versionName: (updateData.versionName || '2.2.0').trim(),
      title: (updateData.title || 'नया ऐप अपडेट उपलब्ध है!').trim(),
      notes: (updateData.notes || 'नये फीचर्स और सुधार जोड़े गए हैं।').trim(),
      updateUrl: (updateData.updateUrl || '').trim(),
      isLiveWebUpdate: Boolean(updateData.isLiveWebUpdate),
      forceUpdate: Boolean(updateData.forceUpdate),
      publishedAtMs: Date.now()
    };

    if (this.isCloudConnected && this.db) {
      await this.db.collection('app_config').doc('update_info').set(payload);
      return payload;
    }
    throw new Error('Cloud Firestore not connected');
  }

  async fetchLatestAppUpdate() {
    if (this.isCloudConnected && this.db) {
      const doc = await this.db.collection('app_config').doc('update_info').get();
      return doc.exists ? doc.data() : null;
    }
    return null;
  }

  async clearAppUpdate() {
    if (this.isCloudConnected && this.db) {
      await this.db.collection('app_config').doc('update_info').delete();
      return true;
    }
    return false;
  }

  // ================= ADMIN SECURITY PIN MANAGEMENT =================
  subscribeAdminPin(callback) {
    if (this.isCloudConnected && this.db) {
      return this.db
        .collection('app_config')
        .doc('admin_security')
        .onSnapshot(
          (doc) => {
            if (doc.exists && doc.data().pin) {
              this.currentAdminPin = String(doc.data().pin);
              localStorage.setItem(this.adminPinKey, this.currentAdminPin);
              if (callback) callback(this.currentAdminPin);
            }
          },
          (err) => console.error('Admin PIN sync error:', err)
        );
    }
    if (callback) callback(this.currentAdminPin);
    return () => {};
  }

  verifyAdminPin(inputPin) {
    return String(inputPin || '').trim() === String(this.currentAdminPin || window.DEFAULT_ADMIN_PIN);
  }

  async changeAdminPin(oldPin, newPin) {
    if (!this.verifyAdminPin(oldPin)) {
      throw new Error('INVALID_OLD_PIN');
    }
    const cleanNewPin = String(newPin || '').trim();
    if (cleanNewPin.length < 4) {
      throw new Error('WEAK_PIN');
    }

    this.currentAdminPin = cleanNewPin;
    localStorage.setItem(this.adminPinKey, cleanNewPin);

    if (this.isCloudConnected && this.db) {
      await this.db.collection('app_config').doc('admin_security').set(
        {
          pin: cleanNewPin,
          updatedAtMs: Date.now()
        },
        { merge: true }
      );
    }
    return true;
  }
}

window.cloudBackend = new CloudBackendManager();
