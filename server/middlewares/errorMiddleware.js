
const errorMiddleware = (err, req, res, next) => {
    const statusCode = Number.isInteger(err.statusCode)
        ? err.statusCode
        : err.name === 'MulterError'
            ? 400
            : 500;

    res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal Server Error',
        errors: err.errors || [],
    });
};

export default errorMiddleware;
