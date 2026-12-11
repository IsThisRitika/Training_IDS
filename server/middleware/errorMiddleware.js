
const errorMiddleware = (err, req, res, next) => {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Validation failed.",
      errors: Object.values(err.errors).map(
        (item) => item.message
      ),
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid data provided.",
    });
  }

  if (err.name === "StrictModeError") {
    return res.status(400).json({
      message: "Unexpected fields are not allowed.",
    });
  }

  res.status(err.statusCode || 500).json({
    message:
      err.statusCode && err.statusCode < 500
        ? err.message
        : "Internal server error.",
  });
};

export default errorMiddleware;
