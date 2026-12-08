
import { Webhook } from 'svix'
import User from '../models/UserSchema.module.js'

const buildUserData = (data) => ({
    email: data.email_addresses?.[0]?.email_address || `${data.id}@noemail.clerk`,
    name: `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'User',
    image: data.image_url || 'https://placehold.co/100x100'
})

export const clerkWebhooks = async (req, res) => {
    let evt
    try {
        const whook = new Webhook(
            process.env.CLERK_WEBHOOK_SECRET
        )

        const payload = req.body.toString('utf8')

        // Verify signature
        evt = await whook.verify(payload, {
            'svix-id': req.headers['svix-id'],
            'svix-timestamp': req.headers['svix-timestamp'],
            'svix-signature': req.headers['svix-signature']
        })
    } catch (error) {
        console.error('Clerk Webhook Verification Error:', error)
        return res.status(400).json({
            success: false,
            message: 'Invalid webhook signature'
        })
    }

    try {
        const { data, type } = evt

        console.log('Clerk Event Type:', type)

        switch (type) {
            case 'user.created': {
                await User.create({
                    _id: data.id,
                    ...buildUserData(data),
                    resume: ''
                })
                console.log('USER CREATED SUCCESSFULLY')
                break
            }

            case 'user.updated': {
                await User.findByIdAndUpdate(
                    data.id,
                    buildUserData(data),
                    { new: true, upsert: true, setDefaultsOnInsert: true }
                )
                console.log('USER UPDATED SUCCESSFULLY')
                break
            }

            case 'user.deleted': {
                await User.findByIdAndDelete(data.id)
                console.log('USER DELETED SUCCESSFULLY')
                break
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Webhook processed successfully'
        })

    } catch (error) {

        console.error('Clerk Webhook Error:', error)

        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}
