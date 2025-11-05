// server.js
import express from 'express';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Monday.com API configuration
const MONDAY_API_URL = 'https://api.monday.com/v2';
const MONDAY_API_TOKEN = process.env.MONDAY_API_TOKEN;
const PRODUCTS_BOARD_ID = process.env.PRODUCTS_BOARD_ID;
const ORDERS_BOARD_ID = process.env.ORDERS_BOARD_ID;
const ORDER_LINE_ITEMS_BOARD_ID = process.env.ORDER_LINE_ITEMS_BOARD_ID;
const STATIC_CUSTOMER_ID = '2023614891';

// Helper function to make Monday.com API calls
async function mondayApiCall(query, variables = {}) {
  const response = await axios.post(
    MONDAY_API_URL,
    { query, variables },
    {
      headers: {
        'Authorization': MONDAY_API_TOKEN,
        'Content-Type': 'application/json',
      },
    }
  );
  
  if (response.data.errors) {
    throw new Error(JSON.stringify(response.data.errors));
  }
  
  return response.data;
}


// Get all products from Monday.com
app.get('/api/products', async (req, res) => {
  try {
    const query = `
      query ($boardId: ID!) {
        boards(ids: [$boardId]) {
          columns {
            id
            title
            type
          }
          items_page {
            items {
              id
              name
              column_values {
                id
                text
                value
              }
            }
          }
        }
      }
    `;

    const data = await mondayApiCall(query, { boardId: PRODUCTS_BOARD_ID });
    const board = data.data.boards[0];
    const columns = board.columns;
    const items = board.items_page.items;

    // Find columns
    const priceCol = columns.find(c => c.title.toLowerCase().includes('price'));
    const skuCol = columns.find(c => c.title.toLowerCase() === 'sku');
    const statusCol = columns.find(c => c.title.toLowerCase() === 'status');
    const codeCol = columns.find(c => c.title.toLowerCase().includes('code'));

    const products = items.map(item => {
      const cols = {};
      item.column_values.forEach(col => {
        cols[col.id] = col.text || col.value;
      });

      return {
        id: item.id,
        name: item.name,
        price: parseFloat(cols[priceCol?.id]) || 0,
        unitPrice: parseFloat(cols[priceCol?.id]) || 0,
        sku: cols[skuCol?.id] || '',
        status: cols[statusCol?.id] || '',
        productCode: cols[codeCol?.id] || '',
        description: item.name
      };
    });

    res.json(products);
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get board columns
app.get('/api/boards/:boardId/columns', async (req, res) => {
  try {
    const query = `
      query ($boardId: ID!) {
        boards(ids: [$boardId]) {
          columns {
            id
            title
            type
          }
        }
      }
    `;

    const data = await mondayApiCall(query, { boardId: req.params.boardId });
    res.json(data.data.boards[0].columns);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create order
app.post('/api/orders', async (req, res) => {
  console.log('POST /api/orders - Request received');
  console.log('Body:', JSON.stringify(req.body, null, 2));

  try {
    const { items } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'No items found' });
    }

    const orderName = `Order-${Date.now()}`;
    const orderDate = new Date().toISOString().split('T')[0];
    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    console.log('Creating order:', orderName);

    // === Fetch board columns ===
    const orderColsQuery = `
      query { boards(ids: [${ORDERS_BOARD_ID}]) { columns { id title type } } }
    `;
    const orderCols = (await mondayApiCall(orderColsQuery)).data.boards[0].columns;

    const lineColsQuery = `
      query { boards(ids: [${ORDER_LINE_ITEMS_BOARD_ID}]) { columns { id title type } } }
    `;
    const lineCols = (await mondayApiCall(lineColsQuery)).data.boards[0].columns;

    // === Map order columns ===
    const orderStatusCol = orderCols.find(c => c.title.trim() === 'Status');
    const orderDescCol = orderCols.find(c => c.title.trim() === 'Description');
    const orderDateCol = orderCols.find(c => c.title.trim() === 'Date');
    const totalPriceCol = orderCols.find(c => c.title.trim() === 'TotalPrice');
    const cusColId = orderCols.find(c => c.title.trim() === 'Customers');

    // Log order columns 
    console.log('✅ Order column map:', {
    status: orderStatusCol?.id || '❌ missing',
    desc: orderDescCol?.id || '❌ missing',
    date: orderDateCol?.id || '❌ missing',
    totalPrice: totalPriceCol?.id || '❌ missing',
    customer: cusColId?.id || '❌ missing',
    });

    const orderInitialValues = {};

    if (orderStatusCol) orderInitialValues[orderStatusCol.id] = { label: 'Order Placed' };
    if (orderDateCol) orderInitialValues[orderDateCol.id] = { date: orderDate };
    if (orderDescCol) orderInitialValues[orderDescCol.id] = items.map(i => `${i.name} x${i.quantity}`).join(', ');
    if (cusColId) orderInitialValues[cusColId.id] = { linkedPulseIds: [{ linkedPulseId: STATIC_CUSTOMER_ID }] };
    if (totalPriceCol) orderInitialValues[totalPriceCol.id] = totalAmount;

    if (Object.keys(orderInitialValues).length === 0) {
    throw new Error('No valid order columns found — check column titles on Monday.com');
    }

    const orderColValuesStr = JSON.stringify(orderInitialValues).replace(/"/g, '\\"');
    const createOrderMutation = `
      mutation {
        create_item(
          board_id: ${ORDERS_BOARD_ID},
          item_name: "${orderName}",
          column_values: "${orderColValuesStr}"
        ) {
          id
        }
      }
    `

    const orderResult = await mondayApiCall(createOrderMutation);
    const orderId = orderResult.data.create_item.id;
    console.log('✓ Order created with ID:', orderId);

    // === Map line item columns ===
    const lineStatusCol = lineCols.find(c => c.title === 'Status');
    const lineSkuCol = lineCols.find(c => c.title === 'SKU');
    const lineDateCol = lineCols.find(c => c.title === 'Date');
    const lineOrderCol = lineCols.find(c => c.title.includes('Order'));
    const lineProductCol = lineCols.find(c => c.title.includes('Product'));
    const lineCustomerCol = lineCols.find(c => c.title.includes('Customer'));
    const lineQuantityCol = lineCols.find(c => c.title.includes('Quantity'));

    // Log columns
    console.log('✅ Order line items column map:', {
    status: lineStatusCol?.id || '❌ missing',
    sku: lineSkuCol?.id || '❌ missing',
    order: lineOrderCol?.id || '❌ missing',
    product: lineProductCol?.id || '❌ missing',
    Customer: lineCustomerCol?.id || '❌ missing',
    Quantity: lineQuantityCol?.id || '❌ missing',
    });

    const lineItemIds = [];

    // === Create line items ===
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const lineItemName = `${item.name} (Qty: ${item.quantity})`;
      // const lineTotal = item.price * item.quantity;

      const lineColumnValues = {};
      if (lineStatusCol) lineColumnValues[lineStatusCol.id] = { label: 'Ready for Supplier Selection' };
      if (lineSkuCol) lineColumnValues[lineSkuCol.id] = item.sku || '';
      if (lineQuantityCol) lineColumnValues[lineQuantityCol.id] = item.quantity || 1;
      if (lineDateCol) lineColumnValues[lineDateCol.id] = orderDate;
     

      // link Order, Product
      if (lineOrderCol) {
        lineColumnValues[lineOrderCol.id] = { linkedPulseIds: [{ linkedPulseId: orderId }] };
      }
      if (lineProductCol) {
        lineColumnValues[lineProductCol.id] = { linkedPulseIds: [{ linkedPulseId: item.id }] };
      }

      const lineColumnValuesStr = JSON.stringify(lineColumnValues).replace(/"/g, '\\"');

      const createLineItemMutation = `
        mutation {
          create_item(
            board_id: ${ORDER_LINE_ITEMS_BOARD_ID},
            item_name: "${lineItemName.replace(/"/g, '\\"')}",
            column_values: "${lineColumnValuesStr}"
          ) {
            id
          }
        }
      `;

      const lineResult = await mondayApiCall(createLineItemMutation);
      const lineItemId = lineResult.data.create_item.id;
      lineItemIds.push(lineItemId);
      console.log(`✓ Line item created: ${lineItemName} → ID: ${lineItemId}`);
    }

    console.log('✅ All items created and linked successfully');

    res.json({
      success: true,
      orderId,
      orderName,
      lineItemIds,
      totalAmount,
      message: 'Order and line items created successfully with all linked columns!'
    });

  } catch (error) {
    console.error('ERROR:', error.message);
    console.error('STACK:', error.stack);
    res.status(500).json({ error: error.message });
  }
});


// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK',
    config: {
      products: PRODUCTS_BOARD_ID,
      orders: ORDERS_BOARD_ID,
      lineItems: ORDER_LINE_ITEMS_BOARD_ID,
      hasToken: !!MONDAY_API_TOKEN
    }
  });
});

app.listen(PORT, () => {
  console.log('\n=================================');
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('=================================');
  console.log('Products Board:', PRODUCTS_BOARD_ID);
  console.log('Orders Board:', ORDERS_BOARD_ID);
  console.log('Line Items Board:', ORDER_LINE_ITEMS_BOARD_ID);
  console.log('=================================\n');
});