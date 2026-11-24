import { Webhook } from 'svix'
import User from '../models/UserSchema.module.js'

export const clerkWebhooks = async (req, res) => {
    try {
        const whook = new Webhook(
            process.env.CLERK_WEBHOOK_SECRET
        )
        console.log('Webhook body type:', typeof req.body);
        console.log('Is Buffer:', Buffer.isBuffer(req.body));

        const payload = req.body.toString('utf8')
        console.log('Payload received:', payload.length);

        // Verify signature
        whook.verify(payload, {
            'svix-id': req.headers['svix-id'],
            'svix-timestamp': req.headers['svix-timestamp'],
            'svix-signature': req.headers['svix-signature']
        })

        console.log('WEBHOOK VERSION: 2026-11-24-01');

        // Parse payload AFTER verification
        const evt = JSON.parse(payload)

        console.log('Parsed event:', evt);
        console.log('Event type:', evt.type);

        const { data, type } = evt

        console.log('Clerk Event Type:', type)

        switch (type) {
            case 'user.created': {
                const userData = {
                    _id: data.id,
                    email: email || `${data.id}@noemail.clerk`,
                    name: fullName || data.username || email.split('@')[0] || 'User',
                    image: data.image_url || '',
                    resume: ''
                };

                await User.create(userData)
                break
            }

            case 'user.updated': {
                const userData = {
                    email: data.email_addresses[0]?.email_address,
                    name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
                    image: data.image_url
                }

                await User.findByIdAndUpdate(data.id, userData)
                break
            }

            case 'user.deleted': {
                await User.findByIdAndDelete(data.id)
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