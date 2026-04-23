const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const pool = require("../config/database");

// avatar generator
const generateAvatar = (seed) =>
`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;

// ==========================================
// REGISTER
// ==========================================
router.post("/register", async (req, res) => {

    try {

        const { fullName, username, email, password } = req.body;

        if (!fullName || !username || !email || !password) {
            return res.status(400).json({
                success:false,
                message:"All fields required"
            });
        }

        // check username
        const [userCheck] = await pool.query(
        "SELECT id FROM users WHERE username=?",
        [username]);

        if(userCheck.length > 0){
            return res.json({
                success:false,
                message:"Username already exists"
            });
        }

        // check email
        const [emailCheck] = await pool.query(
        "SELECT id FROM users WHERE email=?",
        [email]);

        if(emailCheck.length > 0){
            return res.json({
                success:false,
                message:"Email already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password,10);

        const avatar = generateAvatar(username);

        const [result] = await pool.query(

        `INSERT INTO users
        (fullName,username,email,password,avatar)
        VALUES (?,?,?,?,?)`,

        [fullName,username,email,hashedPassword,avatar]
        );

        res.json({
            success:true,
            message:"User registered",
            userId: result.insertId
        });

    } catch(err){

        console.log(err);

        res.status(500).json({
            success:false,
            message:"Server error"
        });

    }

});


// ==========================================
// LOGIN
// ==========================================
router.post("/login", async (req,res)=>{

    try{

        const {username,password} = req.body;

        const [users] = await pool.query(
        "SELECT * FROM users WHERE username=? OR email=?",
        [username,username]);

        if(users.length === 0){

            return res.json({
                success:false,
                message:"Invalid credentials"
            });

        }

        const user = users[0];

        const match = await bcrypt.compare(password,user.password);

        if(!match){

            return res.json({
                success:false,
                message:"Invalid credentials"
            });

        }

        res.json({
            success:true,
            message:"Login successful",
            user:{
                id:user.id,
                fullName:user.fullName,
                username:user.username,
                email:user.email,
                avatar:user.avatar
            }
        });

    }catch(err){

        console.log(err);

        res.status(500).json({
            success:false,
            message:"Server error"
        });

    }

});

module.exports = router;