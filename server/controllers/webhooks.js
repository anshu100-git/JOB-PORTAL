
import { Webhook } from 'svix'
import User from '../models/UserSchema.module.js'

export const clerkWebhooks = async (req, res) => {
    try {
        const whook = new Webhook(
            process.env.CLERK_WEBHOOK_SECRET
        )

        const payload = req.body.toString('utf8')

        // Verify signature
        await whook.verify(payload, {
            'svix-id': req.headers['svix-id'],
            'svix-timestamp': req.headers['svix-timestamp'],
            'svix-signature': req.headers['svix-signature']
        })

        const evt = JSON.parse(payload)

        const { data, type } = evt

        console.log('Clerk Event Type:', type)

        switch (type) {

            case 'user.created': {

                const email = data.email_addresses[0]?.email_address || `${data.id}@noemail.clerk`;

                const userData = {
                    _id: data.id,
                    email: email,
                    name: `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'User',
                    image: data.image_url || 'https://placehold.co/100x100',
                    resume: ''
                }

                // await User.create(userData)
                const user = await User.create(userData);

                console.log('USER CREATED:', user);
                console.log('DATABASE NAME:', User.db.name);
                console.log('COLLECTION NAME:', User.collection.name);

                console.log('USER CREATED SUCCESSFULLY')
                break
            }

            case 'user.updated': {

                console.log('USER UPDATED EVENT')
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
