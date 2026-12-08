import multer from 'multer'
import path from 'node:path'
import ApiError from '../utils/ApiError.js'
import os from 'node:os'

const ALLOWED_IMAGE_MIMES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml'
])

const fileFilter = (req, file, cb) => {
    if (file.fieldname === 'resume') {
        const ext = path.extname(file.originalname).toLowerCase()
        if (file.mimetype === 'application/pdf' && ext === '.pdf') {
            return cb(null, true)
        }
        return cb(new ApiError(400, 'Only PDF files are allowed for resumes'))
    }

    if (file.fieldname === 'image') {
        if (ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
            return cb(null, true)
        }
        return cb(new ApiError(400, 'Only valid image files (PNG, JPG, WebP, GIF, SVG) are allowed'))
    }

    return cb(new ApiError(400, 'Unsupported upload field'))
}

const upload = multer({
    dest: os.tmpdir(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB
    },
    fileFilter
})

export default upload
