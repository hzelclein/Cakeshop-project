import { useState } from 'react';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { useStore } from '../contexts/StoreContext';

const Contact = () => {
  const { store } = useStore();
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  const phone = store?.phone || '+62 812 3456 7890';
  const email = store?.email || 'hello@bromike.com';
  const address = store?.address || 'Jakarta, Indonesia';
  const businessHours = store?.business_hours || 'Monday – Sunday, 9:00 AM – 9:00 PM';

  const handleSubmit = (e) => {
    e.preventDefault();

    const mailtoLink = `mailto:${email}?subject=${encodeURIComponent(
      subject ? `[Contact] ${subject}` : '[Contact] Message from website'
    )}&body=${encodeURIComponent(
      `Name: ${name}\nEmail: ${senderEmail}\n\n${message}`
    )}`;

    window.location.href = mailtoLink;
    setStatus('mailto');
    e.currentTarget.reset();
    setName('');
    setSenderEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Contact Us</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          We'd love to hear from you. Reach out with any questions, feedback, or special order requests.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12">
        {/* Contact info */}
        <div className="space-y-6">
          <Card hover padding="lg">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <MapPin className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Our Location</h3>
                <p className="text-gray-600 break-words">{address}</p>
              </div>
            </div>
          </Card>
          <Card hover padding="lg">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Phone className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Phone</h3>
                <p className="text-gray-600">{phone}</p>
                <p className="text-sm text-gray-500">Mon–Sun, 9 AM – 6 PM</p>
              </div>
            </div>
          </Card>
          <Card hover padding="lg">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Mail className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Email</h3>
                <p className="text-gray-600 break-words">{email}</p>
              </div>
            </div>
          </Card>
          <Card hover padding="lg">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Business Hours</h3>
                <p className="text-gray-600 break-words">{businessHours}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Contact form */}
        <Card padding="lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Send Us a Message</h2>
          <form
            className="space-y-4"
            onSubmit={handleSubmit}
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Your name"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="How can we help?"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={5}
                placeholder="Write your message here..."
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <Button type="submit" variant="primary" className="w-full">
              Send Message
            </Button>
            {status === 'mailto' && (
              <p className="text-sm text-green-600 text-center">
                Your email app should open with your message ready to send.
              </p>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
};

export default Contact;
