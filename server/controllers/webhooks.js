
import { Webhook } from 'svix';
import User from '../models/UserSchema.module.js';

// API Controller Function to Manage Clerk Users
export const clerkWebhooks = async (req, res) => {
    try {
        // Create Svix instance
        const whook = new Webhook(
            process.env.CLERK_WEBHOOK_SECRET
        );

        // Convert raw Buffer into string
        const payload = req.body.toString('utf8');

        // Verify webhook signature
        whook.verify(payload, {
            'svix-id': req.headers['svix-id'],
            'svix-timestamp': req.headers['svix-timestamp'],
            'svix-signature': req.headers['svix-signature']
        });

        // Convert verified JSON payload into JavaScript object
        const evt = JSON.parse(payload);

        // Extract event data and type
        const { data, type } = evt;

        // Handle different events
        switch (type) {

            // USER CREATED
            case 'user.created': {
                const userData = {
                    _id: data.id,
                    email: data.email_addresses[0]?.email_address,
                    name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
                    image: data.image_url,
                    resume: ''
                };

                await User.create(userData);

                break;
            }

            // USER UPDATED
            case 'user.updated': {
                const userData = {
                    email: data.email_addresses[0]?.email_address,
                    name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
                    image: data.image_url
                };

                await User.findByIdAndUpdate(
                    data.id,
                    userData,
                    { new: true, runValidators: true }
                );

                break;
            }

            // USER DELETED
            case 'user.deleted': {
                await User.findByIdAndDelete(data.id);

                break;
            }

            default:
                console.log(`Unhandled Clerk event: ${type}`);
        }

        return res.status(200).json({
            success: true,
            message: 'Webhook processed successfully'
        });

    } catch (error) {
        console.error('Clerk Webhook Error:', error);

        return res.status(400).json({
            success: false,
            message: 'Webhook verification or processing failed'
        });
    }
};
