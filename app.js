/* =========================================================
   VU NOTES — Unified Core Application & Database Integration
   Victoria University Uganda Student Resource Hub
   ========================================================= */

/* ---------- Structured Course Hierarchy (Faculties & Programs) ---------- */
const VU_STRUCTURE = [
  {
    faculty: "Faculty of Science and Technology",
    programs: [
      { level: "Certificate", name: "Certificate in Software Engineering" },
      { level: "Certificate", name: "Certificate in Computer Science" },
      { level: "Certificate", name: "Certificate in Information Technology" },
      { level: "Certificate", name: "Certificate in Business Computing and Data Analytics" },
      { level: "Certificate", name: "Certificate in Cyber Security and Digital Forensics" },
      { level: "Certificate", name: "Certificate in Artificial Intelligence and Data Science" },
      { level: "Certificate", name: "Certificate in Visual Effects and Animation" },
      { level: "Certificate", name: "Certificate in Agriculture and Rural Innovation" },
      { level: "Certificate", name: "Certificate in Industrial Art and Innovative Design" },
      { level: "Bachelor's", name: "Bachelor of Science in Software Engineering" },
      { level: "Bachelor's", name: "Bachelor of Science in Computer Science" },
      { level: "Bachelor's", name: "Bachelor of Science in Information Technology" },
      { level: "Bachelor's", name: "Bachelor of Business Computing and Data Analytics" },
      { level: "Bachelor's", name: "Bachelor of Science in Cyber Security and Digital Forensics" }
    ]
  },
  {
    faculty: "Faculty of Business and Management",
    programs: [
      { level: "Certificate", name: "Certificate in Business Administration" },
      { level: "Certificate", name: "Certificate in Business Administration - Accounting and Finance" },
      { level: "Certificate", name: "Certificate in International Business" },
      { level: "Certificate", name: "Certificate in Human Resource Management" },
      { level: "Certificate", name: "Certificate in Procurement and Logistics Management" },
      { level: "Certificate", name: "Certificate in Tourism and Hospitality Management" },
      { level: "Certificate", name: "Certificate in Events and Hospitality Management" },
      { level: "Certificate", name: "Certificate in Real Estate and Property Management" },
      { level: "Certificate", name: "Certificate in Hotel Management and Culinary Art" },
      { level: "Certificate", name: "Certificate in International Oil and Gas Management" },
      { level: "Certificate", name: "Certificate in Energy Economics and Finance" },
      { level: "Bachelor's", name: "Bachelor of Business Administration (BBA)" },
      { level: "Bachelor's", name: "Bachelor of Commerce (BCom)" },
      { level: "Bachelor's", name: "Bachelor of Procurement and Logistics Management" },
      { level: "Bachelor's", name: "Bachelor of Tourism and Hotel Management" },
      { level: "Bachelor's", name: "Bachelor of International Business" }
    ]
  },
  {
    faculty: "Faculty of Humanities and Social Sciences",
    programs: [
      { level: "Certificate", name: "Certificate in Social Work and Social Administration" },
      { level: "Certificate", name: "Certificate in Public Administration and Management" },
      { level: "Certificate", name: "Certificate in Journalism and Media Studies" },
      { level: "Certificate", name: "Certificate in International Relations and Diplomatic Studies" },
      { level: "Certificate", name: "Certificate in Guidance and Counselling" },
      { level: "Certificate", name: "Certificate in Music and Dance" },
      { level: "Certificate", name: "Certificate in Film, TV Production and Digital Media" },
      { level: "Bachelor's", name: "Bachelor of Social Work and Social Administration (BSWSA)" },
      { level: "Bachelor's", name: "Bachelor of Public Administration and Management" },
      { level: "Bachelor's", name: "Bachelor of Journalism and Media Studies" },
      { level: "Bachelor's", name: "Bachelor of International Relations and Diplomatic Studies" }
    ]
  },
  {
    faculty: "School of Law",
    programs: [
      { level: "Certificate", name: "Certificate in Legal Studies" },
      { level: "Bachelor's", name: "Bachelor of Laws (LLB)" }
    ]
  },
  {
    faculty: "Faculty of Health Sciences",
    programs: [
      { level: "Certificate", name: "Certificate in Nursing Science" },
      { level: "Certificate", name: "Certificate in Midwifery Science" },
      { level: "Certificate", name: "Certificate in Public Health" },
      { level: "Certificate", name: "Certificate in Pharmacy Practice" },
      { level: "Certificate", name: "Certificate in Human Nutrition and Dietetics" },
      { level: "Bachelor's", name: "Bachelor of Nursing Science" },
      { level: "Bachelor's", name: "Bachelor of Midwifery Science" },
      { level: "Bachelor's", name: "Bachelor of Public Health" },
      { level: "Bachelor's", name: "Bachelor of Human Nutrition and Dietetics" }
    ]
  },
  {
    faculty: "Institute of Education and Life-Long Learning",
    programs: [
      { level: "Certificate", name: "Certificate in Education (Arts)" },
      { level: "Certificate", name: "Certificate in Education (Sciences)" },
      { level: "Certificate", name: "Certificate in Early Childhood Education" },
      { level: "Bachelor's", name: "Bachelor of Education (Arts)" },
      { level: "Bachelor's", name: "Bachelor of Education (Sciences)" }
    ]
  }
];

// Helper to flatten default courses list
const DEFAULT_COURSES = ['General'];
VU_STRUCTURE.forEach(f => {
  f.programs.forEach(p => {
    DEFAULT_COURSES.push(p.name);
  });
});

/* ---------- Seeding Firestore Database ---------- */
async function seedIfNeeded() {
  if (!FIREBASE_READY || !db) return;
  try {
    const seedRef = db.collection('meta').doc('seed_v2');
    const seedDoc = await seedRef.get();
    if (seedDoc.exists) return;

    const batch = db.batch();
    DEFAULT_COURSES.forEach(c => {
      // Find matching faculty & program level
      let faculty = 'General';
      let programLevel = 'General';
      for (const f of VU_STRUCTURE) {
        const found = f.programs.find(p => p.name === c);
        if (found) {
          faculty = f.faculty;
          programLevel = found.level;
          break;
        }
      }
      const newDocRef = db.collection('courses').doc();
      batch.set(newDocRef, { name: c, faculty, programLevel });
    });
    batch.set(seedRef, { done: true, seededAt: firebase.firestore.FieldValue.serverTimestamp() });
    await batch.commit();
    console.log("Firestore course hierarchy seeded successfully.");
  } catch (e) {
    console.error("Seeding error:", e);
  }
}

/* ---------- Firebase Store Implementation ---------- */
const FirebaseStore = {
  watchTutors(cb) {
    return db.collection('tutors').orderBy('createdAt', 'desc').onSnapshot(snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, err => {
      console.error('watchTutors error:', err);
      cb([]);
    });
  },

  watchCourses(cb) {
    return db.collection('courses').onSnapshot(snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, err => {
      console.error('watchCourses error:', err);
      cb([]);
    });
  },

  watchResources(cb) {
    return db.collection('resources').orderBy('createdAt', 'desc').onSnapshot(snap => {
      cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, err => {
      console.error('watchResources error:', err);
      cb([]);
    });
  },

  async uploadStorageFile(file, path) {
    if (!storage) throw new Error("Firebase Storage is not initialized.");
    const ref = storage.ref().child(path);
    const snap = await ref.put(file);
    const downloadURL = await snap.ref.getDownloadURL();
    return { downloadURL, storagePath: path };
  },

  async addResource(r, file) {
    if (!FIREBASE_READY || !db) throw new Error("Firebase is not connected.");
    let downloadURL = '', storagePath = '', fileName = '', fileSize = 0, fileType = '';

    if (file) {
      fileName = file.name;
      fileSize = file.size;
      fileType = file.type || 'application/octet-stream';
      const cleanCourse = (r.course || 'General').replace(/[^a-zA-Z0-9_-]/g, '_');
      const cleanCat = (r.category || 'general').replace(/[^a-zA-Z0-9_-]/g, '_');
      const timeStamp = Date.now();
      const path = `resources/${cleanCourse}/${cleanCat}/${timeStamp}-${file.name}`;
      
      const uploadRes = await FirebaseStore.uploadStorageFile(file, path);
      downloadURL = uploadRes.downloadURL;
      storagePath = uploadRes.storagePath;
    }

    const docData = {
      title: r.title || fileName || 'Untitled Document',
      description: r.description || '',
      course: r.course || 'General',
      faculty: r.faculty || 'General',
      programLevel: r.programLevel || 'General',
      category: r.category || 'lectures',
      resourceType: r.category || 'lectures',
      uploader: r.uploader || 'Anonymous Student',
      uploadedBy: r.uploader || 'Anonymous Student',
      ownerId: getCurrentUserId(),
      fileName: fileName,
      originalFileName: fileName,
      fileURL: downloadURL,
      downloadURL: downloadURL,
      storagePath: storagePath,
      fileSize: fileSize,
      fileType: fileType,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
      const docRef = await db.collection('resources').add(docData);
      return docRef.id;
    } catch (err) {
      // If Firestore metadata document creation fails, attempt to delete uploaded file from Storage
      if (storagePath && storage) {
        try { await storage.ref().child(storagePath).delete(); } catch(e){}
      }
      throw err;
    }
  },

  async deleteResource(id, storagePath, ownerId) {
    if (!FIREBASE_READY || !db) throw new Error("Firebase is not connected.");
    const currentUid = getCurrentUserId();
    if (ownerId && ownerId !== currentUid) {
      throw new Error("You do not have permission to delete this resource.");
    }

    // 1. Delete Firestore Metadata Document
    await db.collection('resources').doc(id).delete();

    // 2. Delete file from Storage if path exists
    if (storagePath && storage) {
      try {
        await storage.ref().child(storagePath).delete();
      } catch (err) {
        console.warn("Storage deletion note:", err.message);
      }
    }
  },

  async addTutor(t, photoFile) {
    if (!FIREBASE_READY || !db) throw new Error("Firebase is not connected.");
    let photoURL = '', storagePath = '';
    
    if (photoFile) {
      const path = `tutor-photos/${Date.now()}-${photoFile.name}`;
      const uploadRes = await FirebaseStore.uploadStorageFile(photoFile, path);
      photoURL = uploadRes.downloadURL;
      storagePath = uploadRes.storagePath;
    }

    const docData = {
      name: t.name,
      subject: t.subject,
      faculty: t.faculty || 'General',
      programLevel: t.programLevel || 'General',
      phone: t.phone,
      email: t.email,
      bio: t.bio || '',
      availability: t.availability || 'Flexible',
      photoURL: photoURL,
      storagePath: storagePath,
      ownerId: getCurrentUserId(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('tutors').add(docData);
  },

  async updateTutor(id, t, photoFile, currentPhotoStoragePath) {
    if (!FIREBASE_READY || !db) throw new Error("Firebase is not connected.");
    let photoURL = t.photoURL || '', storagePath = currentPhotoStoragePath || '';

    if (photoFile) {
      const path = `tutor-photos/${Date.now()}-${photoFile.name}`;
      const uploadRes = await FirebaseStore.uploadStorageFile(photoFile, path);
      photoURL = uploadRes.downloadURL;
      
      // Remove old photo if exists
      if (currentPhotoStoragePath && storage) {
        try { await storage.ref().child(currentPhotoStoragePath).delete(); } catch(e){}
      }
      storagePath = uploadRes.storagePath;
    }

    const updateData = {
      name: t.name,
      subject: t.subject,
      faculty: t.faculty || 'General',
      programLevel: t.programLevel || 'General',
      phone: t.phone,
      email: t.email,
      bio: t.bio || '',
      availability: t.availability || 'Flexible',
      photoURL: photoURL,
      storagePath: storagePath,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('tutors').doc(id).update(updateData);
  },

  async deleteTutor(id, photoStoragePath, ownerId) {
    if (!FIREBASE_READY || !db) throw new Error("Firebase is not connected.");
    const currentUid = getCurrentUserId();
    if (ownerId && ownerId !== currentUid) {
      throw new Error("You do not have permission to delete this tutor profile.");
    }

    await db.collection('tutors').doc(id).delete();

    if (photoStoragePath && storage) {
      try {
        await storage.ref().child(photoStoragePath).delete();
      } catch (err) {
        console.warn("Tutor photo storage deletion note:", err.message);
      }
    }
  },

  async addCourse(name, faculty = "General", programLevel = "General") {
    if (!FIREBASE_READY || !db) throw new Error("Firebase is not connected.");
    const existing = await db.collection('courses').where('name', '==', name).get();
    if (existing.empty) {
      await db.collection('courses').add({ name, faculty, programLevel });
    }
  },

  async addBooking(b) {
    if (!FIREBASE_READY || !db) throw new Error("Firebase is not connected.");
    await db.collection('bookings').add({
      ...b,
      ownerId: getCurrentUserId(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
};

/* ---------- Local Store Fallback (for instant local preview) ---------- */
const LOCAL_KEYS = { tutors: 'vu-tutors', courses: 'vu-courses', resources: 'vu-resources', bookings: 'vu-bookings' };
const localListeners = { tutors: [], courses: [], resources: [] };

function localGet(key) { return JSON.parse(localStorage.getItem(key) || '[]'); }
function localSet(key, list) { localStorage.setItem(key, JSON.stringify(list)); }
function localNotify(kind) { localListeners[kind].forEach(cb => cb(localGet(LOCAL_KEYS[kind]))); }

function seedLocalIfNeeded() {
  const existingCourses = localStorage.getItem(LOCAL_KEYS.courses);
  if (!existingCourses) {
    localSet(LOCAL_KEYS.courses, DEFAULT_COURSES.map((name, i) => ({ id: 'c_' + i, name })));
  }
  if (!localStorage.getItem(LOCAL_KEYS.tutors)) localSet(LOCAL_KEYS.tutors, []);
  if (!localStorage.getItem(LOCAL_KEYS.resources)) localSet(LOCAL_KEYS.resources, []);
  if (!localStorage.getItem(LOCAL_KEYS.bookings)) localSet(LOCAL_KEYS.bookings, []);
}

const LocalStore = {
  watchTutors(cb) { localListeners.tutors.push(cb); cb(localGet(LOCAL_KEYS.tutors)); return () => {}; },
  watchCourses(cb) { localListeners.courses.push(cb); cb(localGet(LOCAL_KEYS.courses)); return () => {}; },
  watchResources(cb) { localListeners.resources.push(cb); cb(localGet(LOCAL_KEYS.resources)); return () => {}; },
  
  uploadStorageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ downloadURL: reader.result, storagePath: '' });
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  async addResource(r, file) {
    let fileURL = '', fileName = '', fileSize = 0;
    if (file) {
      fileName = file.name; fileSize = file.size;
      const res = await LocalStore.uploadStorageFile(file);
      fileURL = res.downloadURL;
    }
    const list = localGet(LOCAL_KEYS.resources);
    const newDoc = {
      id: 'r_' + Date.now(),
      ...r,
      ownerId: getCurrentUserId(),
      fileURL, downloadURL: fileURL, fileName, originalFileName: fileName, fileSize,
      createdAt: new Date().toISOString()
    };
    list.unshift(newDoc);
    localSet(LOCAL_KEYS.resources, list);
    localNotify('resources');
  },

  async deleteResource(id) {
    let list = localGet(LOCAL_KEYS.resources);
    list = list.filter(item => item.id !== id);
    localSet(LOCAL_KEYS.resources, list);
    localNotify('resources');
  },

  async addTutor(t, photoFile) {
    let photoURL = '';
    if (photoFile) {
      const res = await LocalStore.uploadStorageFile(photoFile);
      photoURL = res.downloadURL;
    }
    const list = localGet(LOCAL_KEYS.tutors);
    list.unshift({ id: 't_' + Date.now(), ...t, photoURL, ownerId: getCurrentUserId(), createdAt: new Date().toISOString() });
    localSet(LOCAL_KEYS.tutors, list);
    localNotify('tutors');
  },

  async updateTutor(id, t, photoFile) {
    let list = localGet(LOCAL_KEYS.tutors);
    const index = list.findIndex(x => x.id === id);
    if (index !== -1) {
      let photoURL = list[index].photoURL;
      if (photoFile) {
        const res = await LocalStore.uploadStorageFile(photoFile);
        photoURL = res.downloadURL;
      }
      list[index] = { ...list[index], ...t, photoURL, updatedAt: new Date().toISOString() };
      localSet(LOCAL_KEYS.tutors, list);
      localNotify('tutors');
    }
  },

  async deleteTutor(id) {
    let list = localGet(LOCAL_KEYS.tutors);
    list = list.filter(item => item.id !== id);
    localSet(LOCAL_KEYS.tutors, list);
    localNotify('tutors');
  },

  async addCourse(name) {
    const list = localGet(LOCAL_KEYS.courses);
    if (!list.find(c => c.name === name)) {
      list.push({ id: 'c_' + Date.now(), name });
      localSet(LOCAL_KEYS.courses, list);
      localNotify('courses');
    }
  },

  async addBooking(b) {
    const list = localGet(LOCAL_KEYS.bookings);
    list.unshift({ id: 'b_' + Date.now(), ...b, createdAt: new Date().toISOString() });
    localSet(LOCAL_KEYS.bookings, list);
  }
};

if (!FIREBASE_READY) seedLocalIfNeeded();

// Primary store selection: Uses FirebaseStore if configured, else LocalStore
const STORE = FIREBASE_READY ? FirebaseStore : LocalStore;

/* ---------- Setup Banner Render ---------- */
function renderSetupBanner() {
  if (FIREBASE_READY) return;
  const banner = document.createElement('div');
  banner.className = 'setup-banner';
  banner.innerHTML = '⚡ Running in preview mode — uploads are saved locally. Connect your Firebase credentials in <code>js/firebase-config.js</code> to enable live cross-device sharing for all students.';
  document.body.prepend(banner);
}

/* ---------- Shared UI Utilities ---------- */
function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<span class="dot"></span><span class="msg"></span>';
    document.body.appendChild(toast);
  }
  toast.querySelector('.msg').textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 3500);
}

function openModal(id) {
  document.getElementById(id)?.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
  document.body.style.overflow = '';
}

function initials(name) {
  if (!name) return 'VU';
  return name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
}

function timeAgo(iso) {
  if (!iso) return 'just now';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'recently';
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
  return d.toLocaleDateString();
}

function fileSizeLabel(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

/* ---------- Global Event Listeners & Nav Initialization ---------- */
document.addEventListener('DOMContentLoaded', () => {
  renderSetupBanner();

  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
  }

  // Highlight active nav tab
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === here || (here === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });

  // Modal overlay click to close
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.remove('open');
      document.body.style.overflow = '';
    }
  });

  // ESC key to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(m => {
        m.classList.remove('open');
        document.body.style.overflow = '';
      });
    }
  });
});
