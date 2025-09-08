# 📚 Quiz System Website

A full-stack **Quiz System** designed for students to register, take quizzes, and instantly receive results — all within a limited time. This system is ideal for educational institutions or platforms looking to automate and streamline online assessments.

---

## 🚀 Features

- ✅ **User Registration**: Students must sign up with their details before taking any quiz.
- 🧠 **Dynamic Quizzes**: Questions are fetched dynamically from the MySQL database.
- ⏱️ **Timer Functionality**: Each quiz starts with a countdown timer. Students must submit before time runs out.
- 📊 **Instant Results**: Once submitted, results are instantly shown and saved in the database.
- 💾 **Result Storage**: Quiz results along with user details are securely stored in the backend.

---

## 🛠️ Tech Stack

### 🔹 Frontend:
- **HTML**
- **CSS**
- **JavaScript**

### 🔹 Backend:
- **Node.js**
- **Express.js**

### 🔹 Database:
- **MySQL**

---

## 📂 Project Structure

The project consists of the following files and folders:

- `backend/server.js`
Main entry point for the backend server. Built with Node.js and Express.js to handle API routes and database connections.

- `backend/.env`
Contains sensitive environment variables like database credentials and port numbers. This file is not committed to version control.

- `backend/.env.example`
A sample environment configuration file that serves as a template for creating your own .env.

- `backend/package.json`
Manages backend dependencies, scripts, and project metadata for Node.js.

- `backend/package-lock.json`
Auto-generated lock file that ensures consistent installs of backend dependencies.

- `frontend/index.html`
Main HTML file for the frontend quiz interface. It renders the quiz UI for users.

- `README.md`
This file. Contains documentation for understanding, setting up, and running the project.

---

## 💡 How It Works

1. **User Signup**
2. **Quiz Starts with Timer**
3. **Questions Pulled from DB**
4. **User Submits Quiz**
5. **Result Calculated and Shown Instantly**
6. **Data Saved to MySQL Database**


---

## 🛠️ Installation & Setup

```bash
# Clone the repository
git clone https://github.com/your-username/quiz_system.git

# Navigate into the folder
cd quiz_system

# Install dependencies
npm install

# Set up your MySQL DB and update DB config

# Start the server
node app.js


