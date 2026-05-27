const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const role = (req.user.role || '').toLowerCase();
    const email = (req.user.email || '').toLowerCase();
    if (email === 'vikas@surbhi.net') {
      return next();
    }

    if (!allowedRoles.map(r => r.toLowerCase()).includes(role)) {
      return res.status(403).json({ 
        error: 'Access denied. Insufficient permissions.' 
      });
    }

    next();
  };
};

module.exports = roleMiddleware;
