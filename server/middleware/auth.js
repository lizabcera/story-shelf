const auth = (req, res, next) => {
  // Example: check if logged in via session or token
  if (!req.user) {  // assuming you attach user to req in login
    return res.status(401).json({ message: 'Unauthorized' });
  }
  next();
};

module.exports = auth;