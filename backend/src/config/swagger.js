const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'GEMS - Gender Equity Management System API',
      version: '1.0.0',
      description: `
## GEMS API Documentation

The Gender Equity Management System (GEMS) is a comprehensive platform for university Gender and Development (GAD) offices.

### Authentication
All protected endpoints require a valid JWT Bearer token.

### Roles
- **super_admin**: Full system access
- **gad_coordinator**: Manage programs, approve workflows
- **office_encoder**: Data entry for faculty, students, beneficiaries
- **dean_admin**: Read access for their college
- **research_viewer**: Read-only analytics access

### Compliance
This system supports RA 10173 (Data Privacy Act) and RA 9710 (Magna Carta of Women).
      `,
      contact: {
        name: 'GEMS Support',
        email: 'support@gems.edu.ph',
      },
      license: {
        name: 'MIT',
      },
    },
    servers: [
      {
        url: 'http://localhost:5000/api/v1',
        description: 'Development Server',
      },
      {
        url: 'https://api.gems.edu.ph/api/v1',
        description: 'Production Server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'object' } },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            currentPage: { type: 'integer' },
            totalPages: { type: 'integer' },
            totalItems: { type: 'integer' },
            itemsPerPage: { type: 'integer' },
            hasNextPage: { type: 'boolean' },
            hasPrevPage: { type: 'boolean' },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Dashboard', description: 'Analytics & KPI data' },
      { name: 'Faculty & Staff', description: 'Faculty/Staff management' },
      { name: 'Students', description: 'Student records management' },
      { name: 'Programs', description: 'GAD Program management' },
      { name: 'Beneficiaries', description: 'Beneficiary tracking' },
      { name: 'Reports', description: 'Report generation & export' },
      { name: 'Audit Logs', description: 'System audit trail' },
      { name: 'Users', description: 'User management' },
    ],
  },
  apis: ['./src/routes/*.js', './src/models/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
