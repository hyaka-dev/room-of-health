function toggleModal() {
  const modal = document.getElementById("update-sec-btn");
  if (modal.classList.contains("hidden")) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
    // Pre-fill username from localStorage
    const saved = getProfileData();
    if (saved.username) {
      document.getElementById("modal-username").value =
        saved.patientCode || saved.username || "";
    }
  } else {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "auto";
  }
}

function togglePassword(inputId, icon) {
  const input = document.getElementById(inputId);
  if (input.type === "password") {
    input.type = "text";
    icon.textContent = "visibility";
  } else {
    input.type = "password";
    icon.textContent = "visibility_off";
  }
}
// LOCAL STORAGE HELPERS
const STORAGE_KEY = "roh_profile_data";

function getProfileData() {
  return window._profile || {};
}

async function setProfileData(data) {
  await API.put("/api/me", data);
  window._profile = data;
}

// LOAD SAVED DATA ON PAGE LOAD
function loadProfile() {
  const data = getProfileData();

  if (data.fullname)
    document.getElementById("field-fullname").value = data.fullname;
  if (data.email) document.getElementById("field-email").value = data.email;
  if (data.phone) document.getElementById("field-phone").value = data.phone;
  if (data.dob) document.getElementById("field-dob").value = data.dob;
  if (data.emergencyName)
    document.getElementById("field-emergency-name").value = data.emergencyName;
  if (data.emergencyRelation)
    document.getElementById("field-emergency-relation").value =
      data.emergencyRelation;
  if (data.emergencyPhone)
    document.getElementById("field-emergency-phone").value =
      data.emergencyPhone;
  if (data.username)
    if (data.patientCode || data.username)
      document.getElementById("display-username").textContent =
        "ID: " + (data.patientCode || data.username);
}

// SAVE PROFILE
async function saveProfile() {
  const existing = getProfileData();

  const data = {
    ...existing,
    fullname: document.getElementById("field-fullname").value,
    email: document.getElementById("field-email").value,
    phone: document.getElementById("field-phone").value,
    dob: document.getElementById("field-dob").value,
    emergencyName: document.getElementById("field-emergency-name").value,
    emergencyRelation: document.getElementById("field-emergency-relation")
      .value,
    emergencyPhone: document.getElementById("field-emergency-phone").value,
  };
  try {
    await setProfileData(data);
    showToast();
  } catch (e) {
    showToast(e.message);
  }
}

// SAVE SECURITY SETTINGS (modal)
async function saveSecuritySettings() {
  const oldP = document.getElementById("modal-old-password").value,
    newP = document.getElementById("modal-new-password").value;
  try {
    if (oldP || newP)
      await API.post("/api/me/password", {
        oldPassword: oldP,
        newPassword: newP,
      });
    toggleModal();
    showToast("Cập nhật bảo mật thành công!");
  } catch (e) {
    showToast(e.message);
  }
}

// CANCEL — restore from localStorage
function cancelChanges() {
  loadProfile();
}

// TOAST
let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  if (message) {
    toast.querySelector("span:last-child").textContent = message;
  } else {
    toast.querySelector("span:last-child").textContent =
      "Đã lưu thay đổi thành công!";
  }
  toast.classList.remove("hide");
  toast.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    toast.classList.add("hide");
  }, 3000);
}

// EVENT LISTENERS
document.getElementById("save-btn").addEventListener("click", saveProfile);
document.getElementById("cancel-btn").addEventListener("click", cancelChanges);

// INIT
API.guard(["patient"]).then((u) => {
  window._profile = {
    fullname: u.fullname,
    email: u.email,
    phone: u.phone,
    dob: u.dob,
    emergencyName: u.emergencyName,
    emergencyRelation: u.emergencyRelation,
    emergencyPhone: u.emergencyPhone,
    patientCode: u.patientCode,
    username: u.username,
  };
  loadProfile();
});
