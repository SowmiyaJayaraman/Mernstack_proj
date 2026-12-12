const User = require("../Models/User");
const jwt = require("jsonwebtoken");
const bcryptjs = require("bcryptjs");

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// Register user
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    console.log(`[REGISTER] Attempting to register user: ${email}`);

    // Check if user already exists
    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      console.log(`[REGISTER] User already exists: ${email}`);
      return res.status(400).json({
        success: false,
        message: userExists.email === email 
          ? "Email already registered" 
          : "Username already taken"
      });
    }

    // Hash password
    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash(password, salt);

    console.log(`[REGISTER] Creating new user: ${email}`);

    // Create user
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    // Generate token
    const token = generateToken(user._id);

    console.log(`[REGISTER] User registered successfully: ${email}, ID: ${user._id}`);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error(`[REGISTER] Error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: "Registration failed: " + error.message,
    });
  }
};

// Login user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log(`[LOGIN] Attempting to login user: ${email}`);

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      console.log(`[LOGIN] User not found: ${email}`);
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    console.log(`[LOGIN] User found: ${email}, ID: ${user._id}`);

    // Check password
    const isPasswordCorrect = await bcryptjs.compare(password, user.password);
    if (!isPasswordCorrect) {
      console.log(`[LOGIN] Incorrect password for user: ${email}`);
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Generate token
    const token = generateToken(user._id);

    console.log(`[LOGIN] User logged in successfully: ${email}, Token generated`);

    res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error(`[LOGIN] Error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: "Login failed: " + error.message,
    });
  }
};

module.exports = { registerUser, loginUser };
