import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2 } from 'lucide-react';

export default function OrderPlacement() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/products');
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load products' });
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      updateQuantity(product.id, existingItem.quantity + 1);
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity === 0) {
      removeFromCart(productId);
    } else {
      setCart(cart.map(item => 
        item.id === productId ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const placeOrder = async () => {
    if (cart.length === 0) {
      setMessage({ type: 'error', text: 'Cart is empty' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await fetch('http://localhost:3001/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ items: cart }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Order placed successfully!' });
        setCart([]);
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to place order' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error placing order. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      width: '100%',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '2rem',
      boxSizing: 'border-box'
    }}>
      <div style={{ 
        maxWidth: '1600px', 
        margin: '0 auto',
        width: '100%'
      }}>
        
        {/* Header */}
        <header style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <h1 style={{ 
            fontSize: 'clamp(2rem, 5vw, 3rem)', 
            fontWeight: '700', 
            color: 'white', 
            marginBottom: '0.5rem',
            textShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            Order Management
          </h1>
          <p style={{ fontSize: 'clamp(1rem, 2vw, 1.125rem)', color: 'rgba(255,255,255,0.9)' }}>
            Select products and place your order
          </p>
        </header>

        {message.text && (
          <div style={{ 
            marginBottom: '1.5rem', 
            padding: '1rem 1.5rem', 
            borderRadius: '12px',
            background: message.type === 'success' ? '#d1fae5' : '#fee2e2',
            color: message.type === 'success' ? '#065f46' : '#991b1b',
            borderLeft: `4px solid ${message.type === 'success' ? '#10b981' : '#ef4444'}`,
            fontWeight: '600',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            {message.text}
          </div>
        )}

        {/* Main Grid Layout */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: window.innerWidth > 1024 ? '1fr 380px' : '1fr',
          gap: '2rem',
          alignItems: 'start',
          width: '100%'
        }}>
          
          {/* Products Table Section */}
          <div style={{ 
            background: 'white', 
            borderRadius: '16px', 
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            overflow: 'hidden',
            border: '2px solid rgba(255,255,255,0.5)',
            width: '100%'
          }}>
            <div style={{ 
              padding: '1.5rem', 
              background: 'linear-gradient(to right, #6366f1, #4f46e5, #4338ca)',
              borderBottom: '3px solid #4338ca'
            }}>
              <h2 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.875rem)', fontWeight: '700', color: 'white', margin: 0 }}>
                Available Products
              </h2>
            </div>

            {loading && products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <p style={{ color: '#64748b' }}>Loading products...</p>
              </div>
            ) : (
              <div style={{ 
                overflowX: 'auto',
                maxHeight: '600px',
                overflowY: 'auto'
              }}>
                <table style={{ 
                  width: '100%', 
                  borderCollapse: 'collapse',
                  minWidth: '900px'
                }}>
                  <thead style={{ 
                    background: '#f1f5f9', 
                    borderBottom: '3px solid #cbd5e1',
                    position: 'sticky',
                    top: 0,
                    zIndex: 10
                  }}>
                    <tr>
                      <th style={{ 
                        padding: '1rem 1.5rem', 
                        textAlign: 'left', 
                        fontSize: '0.875rem', 
                        fontWeight: '700',
                        color: '#334155',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        borderRight: '1px solid #e2e8f0',
                        background: '#f1f5f9'
                      }}>
                        Product Name
                      </th>
                      <th style={{ 
                        padding: '1rem 1.5rem', 
                        textAlign: 'left', 
                        fontSize: '0.875rem', 
                        fontWeight: '700',
                        color: '#334155',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        borderRight: '1px solid #e2e8f0',
                        background: '#f1f5f9'
                      }}>
                        Description
                      </th>
                      <th style={{ 
                        padding: '1rem 1.5rem', 
                        textAlign: 'left', 
                        fontSize: '0.875rem', 
                        fontWeight: '700',
                        color: '#334155',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        borderRight: '1px solid #e2e8f0',
                        background: '#f1f5f9'
                      }}>
                        SKU
                      </th>
                      <th style={{ 
                        padding: '1rem 1.5rem', 
                        textAlign: 'left', 
                        fontSize: '0.875rem', 
                        fontWeight: '700',
                        color: '#334155',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        borderRight: '1px solid #e2e8f0',
                        background: '#f1f5f9'
                      }}>
                        Price
                      </th>
                      <th style={{ 
                        padding: '1rem 1.5rem', 
                        textAlign: 'left', 
                        fontSize: '0.875rem', 
                        fontWeight: '700',
                        color: '#334155',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        borderRight: '1px solid #e2e8f0',
                        background: '#f1f5f9'
                      }}>
                        Status
                      </th>
                      <th style={{ 
                        padding: '1rem 1.5rem', 
                        textAlign: 'center', 
                        fontSize: '0.875rem', 
                        fontWeight: '700',
                        color: '#334155',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        background: '#f1f5f9'
                      }}>
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product, index) => (
                      <tr 
                        key={product.id}
                        style={{ 
                          background: index % 2 === 0 ? 'white' : '#f8fafc',
                          borderBottom: '1px solid #e2e8f0',
                          transition: 'background 0.2s'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.background = '#eff6ff'}
                        onMouseOut={(e) => e.currentTarget.style.background = index % 2 === 0 ? 'white' : '#f8fafc'}
                      >
                        <td style={{ 
                          padding: '1.25rem 1.5rem',
                          fontWeight: '700',
                          color: '#1e293b',
                          borderRight: '1px solid #e2e8f0'
                        }}>
                          {product.name}
                        </td>
                        <td style={{ 
                          padding: '1.25rem 1.5rem',
                          color: '#64748b',
                          fontSize: '0.875rem',
                          borderRight: '1px solid #e2e8f0'
                        }}>
                          {product.description || 'No description'}
                        </td>
                        <td style={{ 
                          padding: '1.25rem 1.5rem',
                          color: '#475569',
                          fontWeight: '500',
                          borderRight: '1px solid #e2e8f0'
                        }}>
                          {product.sku || 'N/A'}
                        </td>
                        <td style={{ 
                          padding: '1.25rem 1.5rem',
                          fontSize: '1.125rem',
                          fontWeight: '700',
                          color: '#6366f1',
                          borderRight: '1px solid #e2e8f0'
                        }}>
                          ${product.price.toFixed(2)}
                        </td>
                        <td style={{ 
                          padding: '1.25rem 1.5rem',
                          borderRight: '1px solid #e2e8f0'
                        }}>
                          <span style={{ 
                            padding: '0.375rem 1rem',
                            fontSize: '0.875rem',
                            fontWeight: '700',
                            borderRadius: '9999px',
                            background: 'linear-gradient(to right, #d1fae5, #a7f3d0)',
                            color: '#065f46',
                            border: '1px solid #6ee7b7',
                            display: 'inline-block'
                          }}>
                            In Stock
                          </span>
                        </td>
                        <td style={{ 
                          padding: '1.25rem 1.5rem',
                          textAlign: 'center'
                        }}>
                          <button
                            onClick={() => addToCart(product)}
                            style={{ 
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '0.625rem 1.25rem',
                              background: 'linear-gradient(to right, #6366f1, #4f46e5, #4338ca)',
                              color: 'white',
                              fontSize: '0.875rem',
                              fontWeight: '700',
                              borderRadius: '10px',
                              border: 'none',
                              cursor: 'pointer',
                              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                              transition: 'all 0.2s'
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.transform = 'scale(1.05)';
                              e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.2)';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.transform = 'scale(1)';
                              e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                            }}
                          >
                            <Plus size={18} style={{ marginRight: '0.5rem' }} />
                            Add to Cart
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {products.length === 0 && !loading && (
                  <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                    No products available
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cart Section - Aligned with Table */}
          <div style={{ 
            background: 'white', 
            borderRadius: '16px', 
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            border: '2px solid rgba(255,255,255,0.5)',
            position: window.innerWidth > 1024 ? 'sticky' : 'relative',
            top: '2rem',
            width: '100%'
          }}>
            <div style={{ 
              padding: '1.5rem', 
              background: 'linear-gradient(to right, #10b981, #059669, #047857)',
              borderRadius: '14px 14px 0 0',
              borderBottom: '3px solid #047857'
            }}>
              <h2 style={{ 
                fontSize: 'clamp(1.25rem, 3vw, 1.5rem)', 
                fontWeight: '700', 
                color: 'white', 
                display: 'flex', 
                alignItems: 'center',
                margin: 0
              }}>
                <ShoppingCart size={28} style={{ marginRight: '0.75rem' }} />
                Cart ({cart.length})
              </h2>
            </div>

            <div style={{ padding: '1.5rem', maxHeight: '600px', overflowY: 'auto' }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 0' }}>
                  <ShoppingCart size={48} style={{ margin: '0 auto 1rem', color: '#cbd5e1' }} />
                  <p style={{ color: '#64748b', fontWeight: '500' }}>Your cart is empty</p>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '1.5rem' }}>
                    {cart.map(item => (
                      <div key={item.id} style={{ 
                        borderBottom: '1px solid #e2e8f0', 
                        paddingBottom: '1rem', 
                        marginBottom: '1rem',
                        background: '#f8fafc',
                        padding: '1rem',
                        borderRadius: '8px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                          <div style={{ flex: 1 }}>
                            <h3 style={{ fontWeight: '700', color: '#1e293b', margin: '0 0 0.25rem 0', fontSize: '0.95rem', wordBreak: 'break-word' }}>
                              {item.name}
                            </h3>
                            <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>{item.sku}</p>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            style={{ 
                              color: '#ef4444', 
                              background: '#fee2e2',
                              border: 'none',
                              padding: '0.5rem',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                              flexShrink: 0,
                              marginLeft: '0.5rem'
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.background = '#fecaca';
                              e.currentTarget.style.color = '#dc2626';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.background = '#fee2e2';
                              e.currentTarget.style.color = '#ef4444';
                            }}
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#e2e8f0', borderRadius: '8px', padding: '0.25rem' }}>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              style={{ 
                                background: 'white', 
                                border: 'none',
                                padding: '0.5rem',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                              }}
                            >
                              <Minus size={16} />
                            </button>
                            <span style={{ fontWeight: '700', width: '2.5rem', textAlign: 'center' }}>{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              style={{ 
                                background: 'white', 
                                border: 'none',
                                padding: '0.5rem',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                              }}
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                          <span style={{ fontWeight: '700', fontSize: '1.125rem', color: '#6366f1' }}>
                            ${(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ 
                    borderTop: '2px solid #e2e8f0', 
                    paddingTop: '1.25rem', 
                    marginBottom: '1.5rem' 
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '1.25rem', fontWeight: '700', color: '#334155' }}>Total:</span>
                      <span style={{ fontSize: '1.75rem', fontWeight: '700', color: '#6366f1' }}>
                        ${getTotalPrice().toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={placeOrder}
                    disabled={loading}
                    style={{ 
                      width: '100%', 
                      background: loading ? '#94a3b8' : 'linear-gradient(to right, #10b981, #059669, #047857)',
                      color: 'white', 
                      padding: '1rem',
                      borderRadius: '12px',
                      border: 'none',
                      fontWeight: '700',
                      fontSize: '1.125rem',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      if (!loading) {
                        e.currentTarget.style.transform = 'scale(1.02)';
                        e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.2)';
                      }
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                    }}
                  >
                    {loading ? 'Placing Order...' : 'Place Order'}
                  </button>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}