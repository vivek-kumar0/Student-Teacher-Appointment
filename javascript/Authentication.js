import { app } from './firebase-config.js';
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signOut 
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js';
import { 
    getFirestore, 
    doc, 
    setDoc, 
    getDoc 
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js';

document.addEventListener('DOMContentLoaded', function () {
    const auth = getAuth(app);
    const db = getFirestore(app);

    const signInButton = document.getElementById('SignInButton');
    const signUpButton = document.getElementById('SignUpButton');
    const teacherSignUpButton = document.getElementById('TeacherSignUpButton');
    const logoutButton = document.getElementById('logoutButton');

    // ===== Sign In =====
    if (signInButton) {
        signInButton.addEventListener('click', async (event) => {
            event.preventDefault();
            const loginEmail = document.getElementById('SignInEmail').value;
            const loginPassword = document.getElementById('SignInPassword').value;

            let selectedRole = '';
            if (document.getElementById('SignInAdminRadio3').checked) selectedRole = 'Admin';
            else if (document.getElementById('SignInTeacherRadio1').checked) selectedRole = 'Teacher';
            else if (document.getElementById('SignInStudentRadio2').checked) selectedRole = 'Student';

            try {
                const userCredential = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
                const user = userCredential.user;
                const userDoc = await getDoc(doc(db, selectedRole === 'Admin' ? 'admins' : selectedRole === 'Teacher' ? 'teachers' : 'students', user.uid));

                if (!userDoc.exists()) {
                    alert('No user data found for this account.');
                    return;
                }

                const role = userDoc.data().role;
                if (role !== selectedRole) {
                    alert('Incorrect role selected. Please check your role.');
                    return;
                }

                // Redirect based on role
                if (role === 'Admin') window.location.href = '../html/Admin.html';
                else if (role === 'Teacher') window.location.href = '../html/Teacher.html';
                else if (role === 'Student') window.location.href = '../html/Student.html';

            } catch (error) {
                console.error('Sign-in error:', error.code, error.message);
                handleAuthError(error);
            }
        });
    }

    // ===== Sign Up =====
    if (signUpButton) {
        signUpButton.addEventListener('click', async (event) => {
            event.preventDefault();

            const signUpName = document.getElementById('SignUpName').value;
            const signUpEmail = document.getElementById('SignUpWithEmail').value;
            const signUpPassword = document.getElementById('SignUpWithPassword').value;
            const signUpConfirmPassword = document.getElementById('SignUpWithConfirmPassword').value;

            if (signUpPassword !== signUpConfirmPassword) {
                alert('Passwords do not match.');
                return;
            }

            let selectedRole = '';
            if (document.getElementById('SignUpAdminRadio2').checked) selectedRole = 'Admin';
            else if (document.getElementById('SignUpStudentRadio1').checked) selectedRole = 'Student';
            else if (document.getElementById('SignUpTeacherRadio3').checked) selectedRole = 'Teacher';

            if (selectedRole === 'Student') {
                // Only store student info in pending collection (no password)
                try {
                    await setDoc(doc(db, 'pendingStudents', signUpEmail), {
                        name: signUpName,
                        email: signUpEmail,
                        role: 'Student'
                    });
                    alert('Sign-up request submitted. Awaiting admin approval.');
                } catch (error) {
                    console.error('Error submitting signup request:', error.code, error.message);
                    alert('Error submitting signup request.');
                }
            } else {
                // Admin or Teacher: create account immediately
                try {
                    const userCredential = await createUserWithEmailAndPassword(auth, signUpEmail, signUpPassword);
                    const user = userCredential.user;

                    await setDoc(doc(db, selectedRole === 'Admin' ? 'admins' : 'teachers', user.uid), {
                        name: signUpName,
                        email: signUpEmail,
                        role: selectedRole
                    });

                    alert('Sign-up successful!');
                } catch (error) {
                    console.error('Error signing up:', error.code, error.message);
                    handleAuthError(error);
                }
            }
        });
    }

    // ===== Teacher Sign Up (by admin) =====
    if (teacherSignUpButton) {
        teacherSignUpButton.addEventListener('click', async (event) => {
            event.preventDefault();

            const teacherName = document.getElementById('SignUpTeacherName').value;
            const teacherEmail = document.getElementById('SignUpWithTeacherEmail').value;
            const teacherPassword = document.getElementById('SignUpWithTeacherPassword').value;
            const teacherConfirmPassword = document.getElementById('SignUpWithConfirmTeacherPassword').value;
            const department = document.getElementById('DepartmentSelect').value;
            const subject = document.getElementById('SubjectSelect').value;

            if (teacherPassword !== teacherConfirmPassword) {
                alert('Passwords do not match.');
                return;
            }

            try {
                const userCredential = await createUserWithEmailAndPassword(auth, teacherEmail, teacherPassword);
                const user = userCredential.user;

                await setDoc(doc(db, 'teachers', user.uid), {
                    name: teacherName,
                    email: teacherEmail,
                    department,
                    subject,
                    role: 'Teacher'
                });

                alert('Teacher added successfully!');
            } catch (error) {
                console.error('Error adding teacher:', error.code, error.message);
                handleAuthError(error);
            }
        });
    }

    // ===== Logout =====
    if (logoutButton) {
        logoutButton.addEventListener('click', async () => {
            try {
                await signOut(auth);
                window.location.href = '../Index.html';
            } catch (error) {
                console.error('Error signing out:', error);
                alert('Error signing out.');
            }
        });
    }
});

// ===== Error Handling =====
function handleAuthError(error) {
    let errorMessage = '';
    switch (error.code) {
        case 'auth/user-not-found': errorMessage = 'No user found.'; break;
        case 'auth/email-already-in-use': errorMessage = 'Email already in use.'; break;
        case 'auth/invalid-email': errorMessage = 'Invalid email.'; break;
        case 'auth/wrong-password': errorMessage = 'Incorrect password.'; break;
        case 'auth/network-request-failed': errorMessage = 'Network error.'; break;
        default: errorMessage = 'Authentication error.'; break;
    }
    alert(errorMessage);
}
