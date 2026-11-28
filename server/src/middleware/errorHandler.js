export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && Object.hasOwn(error, 'body')) {
    return res.status(400).json({ message: 'Request body must contain valid JSON.' });
  }
  if (error.code === 'P2002') {
    if (error.meta?.target?.includes?.('email')) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }
    return res.status(409).json({ message: 'A record with that unique value already exists.' });
  }
  if (['P2000', 'P2003', 'P2011', 'P2012', 'P2020', 'P2023'].includes(error.code)) {
    return res.status(400).json({ message: error.message });
  }
  console.error(error);
  res.status(error.status || 500).json({
    message: error.status ? error.message : 'Something went wrong. Please try again.',
  });
}
