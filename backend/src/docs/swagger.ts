export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Event Ticket Booking System API',
    version: '1.0.0',
    description: 'REST API for authentication, event management, ticket bookings, and cancellations.'
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/auth/register': {
      post: {
        summary: 'Register a new user account',
        security: [],
        responses: { '201': { description: 'User created with JWT' }, '409': { description: 'Email already exists' } }
      }
    },
    '/api/auth/login': {
      post: {
        summary: 'Authenticate user and issue JWT',
        security: [],
        responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } }
      }
    },
    '/api/events': {
      get: { summary: 'List all upcoming events', responses: { '200': { description: 'Upcoming events' } } },
      post: { summary: 'Create an event (Admin only)', responses: { '201': { description: 'Created' }, '409': { description: 'Duplicate eventCode' } } }
    },
    '/api/events/search': {
      get: { summary: 'Search events by name, venue, category, date range, and price range', responses: { '200': { description: 'Matching events' } } }
    },
    '/api/events/{id}': {
      put: { summary: 'Update an event (Admin only)', responses: { '200': { description: 'Updated' } } },
      delete: { summary: 'Delete an event (Admin only)', responses: { '200': { description: 'Deleted' } } }
    },
    '/api/events/{id}/book': {
      post: { summary: 'Book tickets atomically for an upcoming event', responses: { '201': { description: 'Booked' }, '409': { description: 'Insufficient seats' } } }
    },
    '/api/events/{id}/add-seats': {
      post: { summary: 'Add seats to an event (Admin only)', responses: { '200': { description: 'Seats added' } } }
    },
    '/api/bookings/me': {
      get: { summary: 'List bookings of the authenticated user', responses: { '200': { description: 'User bookings' } } }
    },
    '/api/bookings/{id}/cancel': {
      post: { summary: 'Cancel an owner booking before event start and refund seats', responses: { '200': { description: 'Cancelled' } } }
    }
  }
};
