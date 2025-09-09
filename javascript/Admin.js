import { app } from './firebase-config.js';
import { 
    getAuth, 
    onAuthStateChanged, 
    createUserWithEmailAndPassword 
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js';
import { 
    getFirestore, 
    doc, 
    getDoc, 
    collection, 
    getDocs, 
    setDoc, 
    deleteDoc 
} from 'https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js';
import { deleteTeacher } from './Authentication.js';

document.addEventListener('DOMContentLoaded', function() {
    const auth = getAuth(app);
    const db = getFirestore(app);
    let initialLoad = true;

    onAuthStateChanged(auth, async (user) => {
        if (user && initialLoad) {
            const userId = user.uid;

            try {
                const idTokenResult = await user.getIdTokenResult();
                const userRole = idTokenResult.claims.role;

                if (userRole !== 'Admin') {
                    console.error('User is not an admin');
                    document.getElementById('UserName').textContent = 'Not an admin';
                    return;
                }

                const userDocRef = doc(db, 'admins', userId);
                const userDoc = await getDoc(userDocRef);
                document.getElementById('UserName').textContent = userDoc.exists() 
                    ? userDoc.data().name || 'No Name' 
                    : 'No user data found';

                await updateTable();
                await updatePendingTable();
                await updateStudentsTable();

            } catch (error) {
                console.error('Error getting document for user ID:', userId, 'Error:', error);
                document.getElementById('UserName').textContent = 'Error loading user data';
            } finally {
                initialLoad = false;
            }
        } else if (!user) {
            window.location.href = '../Index.html';
        }
    });
});

async function updateTable() {
    const auth = getAuth(app);
    const db = getFirestore(app);
    const user = auth.currentUser;

    if (user) {
        try {
            const idTokenResult = await user.getIdTokenResult();
            const role = idTokenResult.claims.role;

            if (role === 'Admin') {
                const teacherSnapshot = await getDocs(collection(db, 'teachers'));
                document.getElementById('TeacherNumber').textContent = teacherSnapshot.size;

                const teachers = teacherSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                const tableBody = document.getElementById('TeacherTable');
                tableBody.innerHTML = teachers.map((teacher, index) => `
                    <tr>
                        <th scope="row">${index + 1}</th>
                        <td>${teacher.name}</td>
                        <td>${teacher.Email}</td>
                        <td>${teacher.department}</td>
                        <td>${teacher.subject}</td>
                        <td><button class="btn btn-danger btn-sm delete-teacher" data-id="${teacher.id}">Delete</button></td>
                    </tr>
                `).join('');

                document.querySelectorAll('.delete-teacher').forEach(button => {
                    button.addEventListener('click', async () => {
                        const teacherId = button.getAttribute('data-id');
                        await deleteTeacher(teacherId);
                        alert('Teacher deleted successfully!');
                        await updateTable();
                    });
                });
            }
        } catch (error) {
            console.error('Error updating table:', error);
        }
    }
}

async function updatePendingTable() {
    const db = getFirestore(app);
    const pendingStudentsSnapshot = await getDocs(collection(db, 'pendingStudents'));
    const pendingStudents = pendingStudentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const confirmTableBody = document.getElementById('ConfirmTable');

    confirmTableBody.innerHTML = pendingStudents.map((student, index) => `
        <tr class="text-center">
            <th scope="row">${index + 1}</th>
            <td>${student.name}</td>
            <td>${student.email}</td>
            <td><button class="btn btn-success btn-sm approve-student" data-id="${student.id}" data-email="${student.email}" data-password="${student.password}">Approve</button></td>
            <td><button class="btn btn-danger btn-sm deny-student" data-id="${student.id}">Deny</button></td>
        </tr>
    `).join('');

    document.querySelectorAll('.approve-student').forEach(button => {
        button.addEventListener('click', async () => {
            const studentId = button.getAttribute('data-id');
            const studentEmail = button.getAttribute('data-email');
            const studentPassword = button.getAttribute('data-password');
            await approveStudent(studentId, studentEmail, studentPassword);
            await updatePendingTable();
        });
    });

    document.querySelectorAll('.deny-student').forEach(button => {
        button.addEventListener('click', async () => {
            const studentId = button.getAttribute('data-id');
            await denyStudent(studentId);
            await updatePendingTable();
        });
    });
}

async function updateStudentsTable() {
    const auth = getAuth(app);
    const db = getFirestore(app);
    const user = auth.currentUser;

    if (user) {
        try {
            const idTokenResult = await user.getIdTokenResult();
            if (idTokenResult.claims.role === 'Admin') {
                const studentSnapshot = await getDocs(collection(db, 'students'));
                document.getElementById('StudentNumber').textContent = studentSnapshot.size;

                const students = studentSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                const tableBody = document.getElementById('StudentsTable');
                tableBody.innerHTML = students.map((student, index) => `
                    <tr class="text-center">
                        <th scope="row">${index + 1}</th>
                        <td>${student.name}</td>
                        <td>${student.email}</td>
                    </tr>
                `).join('');
            }
        } catch (error) {
            console.error('Error updating students table:', error);
        }
    }
}

async function approveStudent(studentId, studentEmail, studentPassword) {
    const auth = getAuth(app);
    const db = getFirestore(app);
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, studentEmail, studentPassword);
        const user = userCredential.user;

        // Add student to Firestore without Cloud Function
        await setDoc(doc(db, 'students', user.uid), { 
            name: studentEmail.split('@')[0], 
            email: studentEmail, 
            role: 'Student' 
        });

        // Remove from pending
        await deleteDoc(doc(db, 'pendingStudents', studentId));

        alert('Student approved successfully!');
        await updateStudentsTable();
    } catch (error) {
        console.error('Error approving student:', error);
        alert('Error approving student. Please try again.');
    }
}

async function denyStudent(studentId) {
    const db = getFirestore(app);
    try {
        await deleteDoc(doc(db, 'pendingStudents', studentId));
        alert('Student denied successfully!');
    } catch (error) {
        console.error('Error denying student:', error);
        alert('Error denying student. Please try again.');
    }
}
