// ------------------ تسجيل الدخول / إنشاء حساب ------------------
const loginSection = document.getElementById("login-section");
const appSection = document.getElementById("app-section");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("login-btn");
const signupBtn = document.getElementById("signup-btn");

loginBtn.addEventListener("click", async () => {
  const email = emailInput.value;
  const password = passwordInput.value;
  try {
    const userCred = await auth.signInWithEmailAndPassword(email, password);
    initApp(userCred.user);
  } catch (err) { alert(err.message); }
});

signupBtn.addEventListener("click", async () => {
  const email = emailInput.value;
  const password = passwordInput.value;
  try {
    const userCred = await auth.createUserWithEmailAndPassword(email, password);
    await db.collection("users").doc(userCred.user.uid).set({
      email, uid: userCred.user.uid, name: "", profilePhoto:"default-profile.png",
      isPrivate:true, followers:[], following:[]
    });
    initApp(userCred.user);
  } catch (err) { alert(err.message); }
});

// ------------------ بعد تسجيل الدخول ------------------
function initApp(user){
  loginSection.style.display = "none";
  appSection.style.display = "block";
  document.getElementById("user-name").textContent = user.email;
  document.getElementById("user-photo").src = "default-profile.png";
  listenFriends();
  listenStories();
  listenMessages();
  listenGroups();
  listenAdminNotifications();
}

// ------------------ ألوان المستخدمين ------------------
const userColors = {};
function getUserColor(uid){
  if(userColors[uid]) return userColors[uid];
  const colors = ["#1e88e5","#43a047","#f4511e","#8e24aa","#fdd835","#00acc1","#6d4c41","#e53935","#3949ab","#00897b"];
  const color = colors[Math.floor(Math.random()*colors.length)];
  userColors[uid] = color;
  return color;
}

// ------------------ الشات الخاص ------------------
const chatWindow = document.getElementById("chat-window");
const messageInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");

sendBtn.addEventListener("click", async () => {
  const text = messageInput.value;
  if(!text) return;
  await db.collection("messages").add({
    userId: auth.currentUser.uid,
    text,
    type: "text",
    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
    expireAt: null // يمكن ضبط مدة مؤقتة لاحقًا
  });
  messageInput.value = "";
});

function listenMessages(){
  db.collection("messages").orderBy("timestamp")
  .onSnapshot(snapshot => {
    chatWindow.innerHTML="";
    snapshot.forEach(doc=>{
      const msg = doc.data();
      displayMessage(doc.id,msg);
    });
  });
}

function displayMessage(id,msgData){
  const container = document.createElement("div");
  container.classList.add("chat-message-container");
  const messageEl = document.createElement("div");
  messageEl.classList.add("message");
  messageEl.style.backgroundColor = getUserColor(msgData.userId);

  if(msgData.userId === auth.currentUser.uid) messageEl.classList.add("self");
  else messageEl.classList.add("friend");

  if(msgData.type==="text") messageEl.textContent = msgData.text;
  else if(msgData.type==="image"){ const img=document.createElement("img"); img.src=msgData.url; messageEl.appendChild(img);}
  else if(msgData.type==="audio"){ const audio=document.createElement("audio"); audio.src=msgData.url; audio.controls=true; messageEl.appendChild(audio);}

  // حذف الرسائل
  if(msgData.userId===auth.currentUser.uid){
    const delBtn=document.createElement("button");
    delBtn.textContent="حذف";
    delBtn.addEventListener("click",async ()=>{
      await db.collection("messages").doc(id).delete();
    });
    messageEl.appendChild(delBtn);
  }

  container.appendChild(messageEl);
  chatWindow.appendChild(container);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// ------------------ رفع الصور والصوتيات ------------------
const imageInput = document.getElementById("image-input");
imageInput.addEventListener("change", async (e)=>{
  const file = e.target.files[0]; if(!file) return;
  const storageRef = storage.ref(`chat/${Date.now()}_${file.name}`);
  await storageRef.put(file);
  const url = await storageRef.getDownloadURL();
  await db.collection("messages").add({
    userId: auth.currentUser.uid,
    type: file.type.includes("image")?"image":"audio",
    url,
    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
    expireAt: null
  });
});

// ------------------ ستوري 24 ساعة + من شاهد ------------------
const storyInput = document.getElementById("story-input");
storyInput.addEventListener("change", async (e)=>{
  const file = e.target.files[0]; if(!file) return;
  const storageRef = storage.ref(`stories/${Date.now()}_${file.name}`);
  await storageRef.put(file);
  const url = await storageRef.getDownloadURL();
  const isPrivate = confirm("هل تريد أن تكون الستوري خاصة للأصدقاء فقط؟");
  await db.collection("stories").add({
    userId: auth.currentUser.uid,
    url, timestamp: firebase.firestore.FieldValue.serverTimestamp(),
    private:isPrivate, seenBy:[], expireTime:24*60*60
  });
});

async function listenStories(){
  const snapshot = await db.collection("stories").orderBy("timestamp","desc").get();
  const storiesList = document.getElementById("stories-list");
  storiesList.innerHTML="";
  snapshot.forEach(doc=>{
    const story = doc.data();
    const img = document.createElement("img");
    img.src = story.url; img.classList.add("story");
    img.addEventListener("click", async ()=>{
      if(!story.seenBy.includes(auth.currentUser.uid)){
        story.seenBy.push(auth.currentUser.uid);
        await db.collection("stories").doc(doc.id).update({seenBy:story.seenBy});
      }
      // حساب الوقت منذ المشاهدة
      alert(`تم عرض الستوري! من شاهدها: ${story.seenBy.length}`);
    });
    storiesList.appendChild(img);
  });
}

// ------------------ تغيير خلفية الشات + معاينة ------------------
chatWindow.style.background = "linear-gradient(135deg, #2b0031, #5e0066)";
const bgInput = document.createElement("input");
bgInput.type = "file"; bgInput.accept = "image/*";
bgInput.addEventListener("change", e=>{
  const file = e.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=> chatWindow.style.backgroundImage = `url(${reader.result})`;
  reader.readAsDataURL(file);
});
document.getElementById("chat-section").appendChild(bgInput);

// ------------------ مجموعات الدردشة ------------------
async function listenGroups(){
  const groupsSnapshot = await db.collection("groups").get();
  const groupList = document.getElementById("groups-list");
  groupList.innerHTML="";
  groupsSnapshot.forEach(doc=>{
    const group = doc.data();
    const div = document.createElement("div");
    div.textContent = group.name;
    groupList.appendChild(div);
  });
}

// ------------------ إشعارات الأدمن ------------------
async function listenAdminNotifications(){
  const adminEmail = "k81269962@gmail.com";
  db.collection("users").where("email","==",adminEmail)
    .onSnapshot(snapshot=>{
      snapshot.forEach(doc=>{
        console.log("اشعار: الادمن متصل حاليا");
      });
    });
}