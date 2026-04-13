const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { buildSchema } = require('graphql');

const app = express();

// --- Body parsing middleware (required for POST /graphql) ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Schema (SDL) ---
const schema = buildSchema(`
  type Customer {
    id: ID!
    name: String!
    email: String!
  }

  input CreateCustomerInput {
    name: String!
    email: String!
  }

  input UpdateCustomerInput {
    name: String
    email: String
  }

  type Query {
    customer(id: ID!): Customer
    customers: [Customer!]!
  }

  type Mutation {
    createCustomer(input: CreateCustomerInput!): Customer!
    updateCustomer(id: ID!, input: UpdateCustomerInput!): Customer
    deleteCustomer(id: ID!): Boolean!
  }
`);

// --- Mocked Customer Data ---
let customers = [
  { id: '1', name: 'Alice Johnson', email: 'alice.johnson@example.com' },
  { id: '2', name: 'Bob Smith',     email: 'bob.smith@example.com'     },
  { id: '3', name: 'Carol White',   email: 'carol.white@example.com'   },
];

let nextId = 4;

// --- Resolvers ---
const root = {
  // Queries
  customer: ({ id }) => customers.find((c) => c.id === String(id)) || null,
  customers: () => customers,

  // Mutations
  createCustomer: ({ input }) => {
    const newCustomer = { id: String(nextId++), ...input };
    customers.push(newCustomer);
    return newCustomer;
  },

  updateCustomer: ({ id, input }) => {
    const index = customers.findIndex((c) => c.id === String(id));
    if (index === -1) return null;
    customers[index] = { ...customers[index], ...input };
    return customers[index];
  },

  deleteCustomer: ({ id }) => {
    const index = customers.findIndex((c) => c.id === String(id));
    if (index === -1) return false;
    customers.splice(index, 1);
    return true;
  },
};

// --- GraphQL Endpoint ---
app.use(
  '/graphql',
  graphqlHTTP((req) => ({
    schema,
    rootValue: root,
    graphiql: true,
    customFormatErrorFn: (err) => ({
      message: err.message,
      locations: err.locations,
      path: err.path,
    }),
  }))
);

// --- Health check ---
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 GraphQL API running at http://localhost:${PORT}/graphql`);
  console.log(`   GraphiQL playground available at http://localhost:${PORT}/graphql`);
  console.log(`   Health check at http://localhost:${PORT}/health`);
});
