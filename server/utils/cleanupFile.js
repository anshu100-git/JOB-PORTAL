import fs from 'node:fs/promises'

/**
 * Removes a temporary local file uploaded by Multer, ignoring missing files.
 * @param {string | undefined} filePath
 */
export const removeTempFile = async (filePath) => {
    if (!filePath) return
    try {
        await fs.unlink(filePath)
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Failed to remove temp upload:', error.message)
        }
    }
}
