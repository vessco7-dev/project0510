// 1. Firebase 설정 및 가져오기 (Firebase SDK 모듈 방식)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// 제공해주신 Firebase API 키 정보 입력
const firebaseConfig = {
  apiKey: "AIzaSyAWA6G2KOpMjaLLON2UKtMbSpY5nZvg4gA",
  authDomain: "myproject1-be000.firebaseapp.com",
  projectId: "myproject1-be000",
  storageBucket: "myproject1-be000.firebasestorage.app",
  messagingSenderId: "55840272000",
  appId: "155840272000webe368678009593464640065",
  measurementId: "G-EN12RQRPLV"
};

// Firebase 앱 및 데이터베이스(Firestore) 초기화
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// 2. Cloudinary 사진 업로드 기능 구현
// 제공해주신 Cloudinary 정보
const cloudinaryCloudName = "dofueciuy";
const cloudinaryUploadPreset = "project0509";

const uploadWidgetBtn = document.getElementById("uploadWidget");
const uploadedImage = document.getElementById("uploadedImage");
const imageUrlInput = document.getElementById("imageUrl");

// Cloudinary 업로드 위젯 설정
const myWidget = cloudinary.createUploadWidget(
  {
    cloudName: cloudinaryCloudName,
    uploadPreset: cloudinaryUploadPreset,
    sources: ['local', 'camera'], // 컴퓨터 내 파일 또는 카메라 사용
    multiple: false, // 한 번에 한 장만 업로드
    language: "ko", // 한국어 설정
    text: {
      ko: {
        menu: {
          files: "파일 선택",
          camera: "카메라"
        },
        local: {
          dd_title_single: "여기로 파일을 끌어다 놓으세요",
          browse: "찾아보기"
        }
      }
    }
  },
  (error, result) => {
    if (!error && result && result.event === "success") {
      console.log("사진 업로드 성공! 링크: ", result.info.secure_url);
      
      // 업로드 성공 시 화면에 사진 보여주기 및 주소 저장
      uploadedImage.src = result.info.secure_url;
      uploadedImage.style.display = "block";
      imageUrlInput.value = result.info.secure_url;
      uploadWidgetBtn.innerText = "✅ 사진 첨부 완료 (클릭하여 변경 가능)";
      uploadWidgetBtn.style.backgroundColor = "var(--success-50)";
      uploadWidgetBtn.style.borderColor = "var(--success-500)";
    }
  }
);

// 버튼 클릭 시 업로드 창 열기
uploadWidgetBtn.addEventListener("click", function () {
  myWidget.open();
});

// 3. 자격증 신청 폼 제출 시 Firebase에 데이터 저장하기
const applyForm = document.getElementById("applyForm");
const submitBtn = document.getElementById("submitBtn");

applyForm.addEventListener("submit", async function(e) {
  e.preventDefault(); // 페이지 새로고침 방지 (기본 동작 막기)

  // 사진이 첨부되었는지 확인
  if (!imageUrlInput.value) {
    alert("증명사진을 업로드해주세요.");
    return;
  }

  // 사용자가 입력한 데이터 가져오기
  const name = document.getElementById("applicantName").value;
  const phone = document.getElementById("applicantPhone").value;
  const email = document.getElementById("applicantEmail").value;
  const course = document.getElementById("applicantCourse").value;
  const photoUrl = imageUrlInput.value;

  try {
    // 저장 중 버튼 클릭 막기
    submitBtn.innerText = "신청 중...";
    submitBtn.disabled = true;

    // Firebase Firestore의 'cert_registrations' 컬렉션에 데이터 저장
    await addDoc(collection(db, "cert_registrations"), {
      name: name,
      phone: phone,
      email: email,
      course: course,
      photoUrl: photoUrl,
      status: "신청완료", // 기본 상태
      createdAt: serverTimestamp() // 신청 시간 기록
    });

    alert("자격증 신청이 성공적으로 완료되었습니다!");
    
    // 폼 초기화
    applyForm.reset();
    uploadedImage.style.display = "none";
    imageUrlInput.value = "";
    uploadWidgetBtn.innerText = "📁 여기를 눌러 사진을 첨부하세요 (Cloudinary)";
    uploadWidgetBtn.style.backgroundColor = "";
    uploadWidgetBtn.style.borderColor = "";

    // 메인 화면으로 돌아가기 (선택 사항)
    // window.showSection('home');

  } catch (error) {
    console.error("저장 중 오류 발생: ", error);
    alert("신청 중 오류가 발생했습니다. 다시 시도해주세요.");
  } finally {
    // 버튼 원래대로 복구
    submitBtn.innerText = "자격증 신청하기";
    submitBtn.disabled = false;
  }
});

// 4. 관리자 페이지에서 신청 데이터 불러오기
window.loadRegistrations = async function() {
  const listContainer = document.getElementById("registrationList");
  listContainer.innerHTML = "데이터를 불러오는 중입니다...";

  try {
    // 데이터를 최신순으로 가져오는 쿼리 작성
    const q = query(collection(db, "cert_registrations"), orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    
    listContainer.innerHTML = ""; // 기존 내용 지우기

    if (querySnapshot.empty) {
      listContainer.innerHTML = "<p>아직 신청 내역이 없습니다.</p>";
      return;
    }

    // 가져온 데이터를 하나씩 HTML로 만들어서 화면에 추가
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // 날짜 포맷팅 (안전하게 처리)
      const dateString = data.createdAt ? data.createdAt.toDate().toLocaleString('ko-KR') : '방금 전';
      
      const itemHTML = `
        <div class="registration-item">
          <div class="registration-info">
            <span class="registration-course">${data.course}</span>
            <span class="registration-name">${data.name} 님 <span style="font-size:12px; font-weight:400; color:var(--neutral-500); margin-left:8px">${dateString}</span></span>
            <span style="font-size:14px; color:var(--neutral-600)">📞 ${data.phone} | ✉️ ${data.email}</span>
            <span class="badge badge-success" style="width: fit-content; margin-top:4px;">${data.status}</span>
          </div>
          <div>
            <a href="${data.photoUrl}" target="_blank" class="btn btn-outline" style="padding: 6px 12px; font-size: 13px;">사진 보기</a>
          </div>
        </div>
      `;
      listContainer.innerHTML += itemHTML;
    });

  } catch (error) {
    console.error("데이터 불러오기 오류:", error);
    listContainer.innerHTML = "<p style='color:red;'>데이터를 불러오는데 실패했습니다.</p>";
  }
};
