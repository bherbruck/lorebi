import React, { useState } from 'react';

// LoreBI UI Mockup - Industrial Data Aesthetic
// Clean, utilitarian design inspired by control rooms and terminal interfaces

const LoreBIMockup = () => {
  const [activeTab, setActiveTab] = useState('chat');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedDashboard, setSelectedDashboard] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { role: 'user', content: 'Show me production by site for last week' },
    { role: 'assistant', content: 'Here\'s production by site for the last 7 days:', hasViz: true },
  ]);
  const [inputValue, setInputValue] = useState('');

  const sources = [
    { name: 'erp', type: 'live', status: 'connected', provisioned: true },
    { name: 'scada', type: 'live', status: 'connected', provisioned: true },
    { name: 'sales_history', type: 'extract_table', status: 'fresh', lastRefresh: '2h ago' },
    { name: 'production_archive', type: 'extract_file', status: 'fresh', lastRefresh: '6h ago' },
  ];

  const dashboards = [
    { name: 'production-by-site', title: 'Production by Site', tags: ['ops'], modified: '2h ago' },
    { name: 'dealer-performance', title: 'Dealer Performance', tags: ['sales'], modified: '1d ago' },
    { name: 'inventory-levels', title: 'Inventory Levels', tags: ['ops'], modified: '3d ago' },
    { name: 'q4-sales-report', title: 'Q4 Sales Report', tags: ['sales', 'quarterly'], modified: '1w ago' },
  ];

  const schemas = [
    { name: 'main', tables: ['production_daily', 'dealers', 'inventory_current'] },
    { name: 'sales', tables: ['orders', 'customers', 'shipments'] },
    { name: 'lorebi', tables: ['sources', 'dashboards', 'logs'], system: true },
  ];

  // Mock chart data
  const chartData = [
    { site: 'Saranac', tons: 142 },
    { site: 'Coldwater', tons: 98 },
    { site: 'Ionia', tons: 67 },
  ];

  const maxTons = Math.max(...chartData.map(d => d.tons));

  return (
    <div style={{
      fontFamily: "'JetBrains Mono', 'SF Mono', 'Consolas', monospace",
      backgroundColor: '#0a0a0a',
      color: '#e0e0e0',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      fontSize: '13px',
      lineHeight: 1.5,
    }}>
      {/* Top Bar */}
      <header style={{
        height: '48px',
        backgroundColor: '#111',
        borderBottom: '1px solid #252525',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '-0.5px',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
            LoreBI
          </div>
          <div style={{
            fontSize: '11px',
            color: '#666',
            padding: '2px 8px',
            backgroundColor: '#1a1a1a',
            borderRadius: '4px',
          }}>
            v0.1.0
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '11px',
            color: '#10b981',
          }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: '#10b981',
              animation: 'pulse 2s infinite',
            }}/>
            DuckDB Connected
          </div>
          <button style={{
            backgroundColor: 'transparent',
            border: '1px solid #333',
            color: '#888',
            padding: '6px 12px',
            borderRadius: '4px',
            fontSize: '12px',
            cursor: 'pointer',
          }}>
            Settings
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Sidebar */}
        <aside style={{
          width: sidebarCollapsed ? '48px' : '260px',
          backgroundColor: '#0f0f0f',
          borderRight: '1px solid #252525',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.2s ease',
          flexShrink: 0,
        }}>
          {/* Sidebar Toggle */}
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: '#666',
              padding: '12px',
              cursor: 'pointer',
              textAlign: 'left',
              borderBottom: '1px solid #1a1a1a',
            }}
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>

          {!sidebarCollapsed && (
            <div style={{ flex: 1, overflow: 'auto', padding: '8px' }}>
              {/* Data Sources */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  color: '#555',
                  padding: '8px 8px 4px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  Sources
                  <button style={{
                    backgroundColor: '#1a1a1a',
                    border: 'none',
                    color: '#888',
                    fontSize: '14px',
                    cursor: 'pointer',
                    padding: '2px 6px',
                    borderRadius: '3px',
                  }}>+</button>
                </div>
                {sources.map(source => (
                  <div key={source.name} style={{
                    padding: '8px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '2px',
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#1a1a1a'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '2px',
                      backgroundColor: source.type === 'live' ? '#3b82f6' : 
                                       source.type === 'extract_table' ? '#8b5cf6' : '#f59e0b',
                    }}/>
                    <span style={{ flex: 1, color: '#ccc' }}>{source.name}</span>
                    {source.provisioned && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="#555">
                        <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                      </svg>
                    )}
                    <span style={{
                      fontSize: '10px',
                      color: source.status === 'connected' || source.status === 'fresh' ? '#10b981' : '#ef4444',
                    }}>●</span>
                  </div>
                ))}
              </div>

              {/* Schemas */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  color: '#555',
                  padding: '8px 8px 4px',
                }}>
                  Schemas
                </div>
                {schemas.map(schema => (
                  <details key={schema.name} style={{ marginBottom: '2px' }}>
                    <summary style={{
                      padding: '6px 8px',
                      cursor: 'pointer',
                      borderRadius: '4px',
                      color: schema.system ? '#555' : '#ccc',
                      fontSize: '12px',
                      listStyle: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}>
                      <span style={{ fontSize: '10px', color: '#666' }}>▶</span>
                      {schema.name}
                      <span style={{ fontSize: '10px', color: '#444' }}>({schema.tables.length})</span>
                    </summary>
                    <div style={{ paddingLeft: '24px' }}>
                      {schema.tables.map(table => (
                        <div key={table} style={{
                          padding: '4px 8px',
                          fontSize: '11px',
                          color: '#888',
                          cursor: 'pointer',
                        }}>
                          {table}
                        </div>
                      ))}
                    </div>
                  </details>
                ))}
              </div>

              {/* Dashboards */}
              <div>
                <div style={{
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  color: '#555',
                  padding: '8px 8px 4px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  Dashboards
                </div>
                {dashboards.map(dash => (
                  <div 
                    key={dash.name}
                    onClick={() => {
                      setSelectedDashboard(dash);
                      setActiveTab('dashboard');
                    }}
                    style={{
                      padding: '8px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      marginBottom: '2px',
                      backgroundColor: selectedDashboard?.name === dash.name ? '#1a2e1a' : 'transparent',
                      borderLeft: selectedDashboard?.name === dash.name ? '2px solid #10b981' : '2px solid transparent',
                    }}
                    onMouseEnter={e => {
                      if (selectedDashboard?.name !== dash.name) {
                        e.currentTarget.style.backgroundColor = '#1a1a1a';
                      }
                    }}
                    onMouseLeave={e => {
                      if (selectedDashboard?.name !== dash.name) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    <div style={{ color: '#ccc', marginBottom: '2px' }}>{dash.title}</div>
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                      {dash.tags.map(tag => (
                        <span key={tag} style={{
                          fontSize: '9px',
                          padding: '1px 4px',
                          backgroundColor: '#252525',
                          borderRadius: '2px',
                          color: '#888',
                        }}>{tag}</span>
                      ))}
                      <span style={{ fontSize: '10px', color: '#444', marginLeft: 'auto' }}>{dash.modified}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Tabs */}
          <div style={{
            display: 'flex',
            borderBottom: '1px solid #252525',
            backgroundColor: '#0f0f0f',
          }}>
            {['chat', 'dashboard', 'sql'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '12px 20px',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderBottom: activeTab === tab ? '2px solid #10b981' : '2px solid transparent',
                  color: activeTab === tab ? '#fff' : '#666',
                  cursor: 'pointer',
                  fontSize: '12px',
                  textTransform: 'capitalize',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab === 'chat' ? '💬 Chat' : tab === 'dashboard' ? '📊 Dashboard' : '⌨️ SQL'}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
            {activeTab === 'chat' && (
              <>
                {/* Messages */}
                <div style={{ flex: 1, padding: '24px', overflow: 'auto' }}>
                  {chatMessages.map((msg, i) => (
                    <div key={i} style={{
                      marginBottom: '24px',
                      maxWidth: '800px',
                    }}>
                      <div style={{
                        fontSize: '10px',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                        color: msg.role === 'user' ? '#3b82f6' : '#10b981',
                        marginBottom: '8px',
                      }}>
                        {msg.role === 'user' ? 'You' : 'Claude'}
                      </div>
                      <div style={{
                        color: '#e0e0e0',
                        lineHeight: 1.6,
                      }}>
                        {msg.content}
                      </div>
                      {msg.hasViz && (
                        <div style={{
                          marginTop: '16px',
                          padding: '20px',
                          backgroundColor: '#111',
                          borderRadius: '8px',
                          border: '1px solid #252525',
                        }}>
                          {/* Mock Bar Chart */}
                          <div style={{ marginBottom: '16px' }}>
                            <div style={{ fontSize: '11px', color: '#888', marginBottom: '12px' }}>
                              Production by Site (tons) — Last 7 Days
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {chartData.map(d => (
                                <div key={d.site} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <div style={{ width: '80px', fontSize: '12px', color: '#ccc' }}>{d.site}</div>
                                  <div style={{
                                    flex: 1,
                                    height: '24px',
                                    backgroundColor: '#1a1a1a',
                                    borderRadius: '2px',
                                    overflow: 'hidden',
                                  }}>
                                    <div style={{
                                      width: `${(d.tons / maxTons) * 100}%`,
                                      height: '100%',
                                      backgroundColor: '#10b981',
                                      borderRadius: '2px',
                                      transition: 'width 0.5s ease',
                                    }}/>
                                  </div>
                                  <div style={{ width: '50px', fontSize: '12px', color: '#888', textAlign: 'right' }}>
                                    {d.tons}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div style={{
                            display: 'flex',
                            gap: '8px',
                            paddingTop: '12px',
                            borderTop: '1px solid #252525',
                          }}>
                            <button style={{
                              backgroundColor: '#1a1a1a',
                              border: '1px solid #333',
                              color: '#888',
                              padding: '6px 12px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              cursor: 'pointer',
                            }}>
                              Save as Dashboard
                            </button>
                            <button style={{
                              backgroundColor: '#1a1a1a',
                              border: '1px solid #333',
                              color: '#888',
                              padding: '6px 12px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              cursor: 'pointer',
                            }}>
                              View SQL
                            </button>
                            <button style={{
                              backgroundColor: '#1a1a1a',
                              border: '1px solid #333',
                              color: '#888',
                              padding: '6px 12px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              cursor: 'pointer',
                            }}>
                              Export CSV
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Input */}
                <div style={{
                  padding: '16px 24px',
                  borderTop: '1px solid #252525',
                  backgroundColor: '#0a0a0a',
                }}>
                  <div style={{
                    display: 'flex',
                    gap: '12px',
                    maxWidth: '800px',
                  }}>
                    <input
                      type="text"
                      value={inputValue}
                      onChange={e => setInputValue(e.target.value)}
                      placeholder="Ask about your data..."
                      style={{
                        flex: 1,
                        backgroundColor: '#111',
                        border: '1px solid #333',
                        borderRadius: '6px',
                        padding: '12px 16px',
                        color: '#e0e0e0',
                        fontSize: '13px',
                        outline: 'none',
                        fontFamily: 'inherit',
                      }}
                    />
                    <button style={{
                      backgroundColor: '#10b981',
                      border: 'none',
                      color: '#000',
                      padding: '12px 24px',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}>
                      Send
                    </button>
                  </div>
                  <div style={{
                    marginTop: '8px',
                    fontSize: '11px',
                    color: '#444',
                  }}>
                    Try: "Compare Q3 vs Q4 sales" or "Which dealers haven't ordered in 60 days?"
                  </div>
                </div>
              </>
            )}

            {activeTab === 'dashboard' && (
              <div style={{ padding: '24px' }}>
                {selectedDashboard ? (
                  <>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '24px',
                    }}>
                      <div>
                        <h2 style={{ margin: 0, fontSize: '18px', color: '#fff', fontWeight: 600 }}>
                          {selectedDashboard.title}
                        </h2>
                        <div style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>
                          Last modified {selectedDashboard.modified}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button style={{
                          backgroundColor: '#1a1a1a',
                          border: '1px solid #333',
                          color: '#888',
                          padding: '8px 16px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}>
                          Edit
                        </button>
                        <button style={{
                          backgroundColor: '#1a1a1a',
                          border: '1px solid #333',
                          color: '#888',
                          padding: '8px 16px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}>
                          Refresh
                        </button>
                      </div>
                    </div>

                    {/* Dashboard Grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: '16px',
                    }}>
                      {/* Chart 1 */}
                      <div style={{
                        backgroundColor: '#111',
                        borderRadius: '8px',
                        border: '1px solid #252525',
                        padding: '20px',
                      }}>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '16px' }}>
                          Production by Site
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {chartData.map(d => (
                            <div key={d.site} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{ width: '70px', fontSize: '11px', color: '#ccc' }}>{d.site}</div>
                              <div style={{
                                flex: 1,
                                height: '20px',
                                backgroundColor: '#1a1a1a',
                                borderRadius: '2px',
                                overflow: 'hidden',
                              }}>
                                <div style={{
                                  width: `${(d.tons / maxTons) * 100}%`,
                                  height: '100%',
                                  backgroundColor: '#10b981',
                                }}/>
                              </div>
                              <div style={{ width: '40px', fontSize: '11px', color: '#666', textAlign: 'right' }}>
                                {d.tons}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Chart 2 */}
                      <div style={{
                        backgroundColor: '#111',
                        borderRadius: '8px',
                        border: '1px solid #252525',
                        padding: '20px',
                      }}>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '16px' }}>
                          Trend (7 days)
                        </div>
                        <svg viewBox="0 0 300 100" style={{ width: '100%', height: '80px' }}>
                          <polyline
                            points="0,80 50,60 100,70 150,40 200,45 250,30 300,35"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="2"
                          />
                          <polyline
                            points="0,80 50,60 100,70 150,40 200,45 250,30 300,35"
                            fill="url(#gradient)"
                            stroke="none"
                          />
                          <defs>
                            <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10b981" stopOpacity="0.3"/>
                              <stop offset="100%" stopColor="#10b981" stopOpacity="0"/>
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>

                      {/* Stats */}
                      <div style={{
                        backgroundColor: '#111',
                        borderRadius: '8px',
                        border: '1px solid #252525',
                        padding: '20px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '16px',
                      }}>
                        {[
                          { label: 'Total Tons', value: '307', change: '+12%' },
                          { label: 'Avg Uptime', value: '94%', change: '+2%' },
                          { label: 'Shrink', value: '11%', change: '-1%' },
                        ].map(stat => (
                          <div key={stat.label}>
                            <div style={{ fontSize: '10px', color: '#666', marginBottom: '4px' }}>{stat.label}</div>
                            <div style={{ fontSize: '24px', color: '#fff', fontWeight: 600 }}>{stat.value}</div>
                            <div style={{
                              fontSize: '11px',
                              color: stat.change.startsWith('+') ? '#10b981' : '#ef4444',
                            }}>{stat.change}</div>
                          </div>
                        ))}
                      </div>

                      {/* Table */}
                      <div style={{
                        backgroundColor: '#111',
                        borderRadius: '8px',
                        border: '1px solid #252525',
                        padding: '20px',
                      }}>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '12px' }}>
                          Recent Activity
                        </div>
                        <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ color: '#666', textAlign: 'left' }}>
                              <th style={{ padding: '6px 8px', borderBottom: '1px solid #252525' }}>Site</th>
                              <th style={{ padding: '6px 8px', borderBottom: '1px solid #252525' }}>Product</th>
                              <th style={{ padding: '6px 8px', borderBottom: '1px solid #252525', textAlign: 'right' }}>Tons</th>
                            </tr>
                          </thead>
                          <tbody style={{ color: '#ccc' }}>
                            {[
                              ['Saranac', 'Pellets', '45'],
                              ['Coldwater', 'Pellets', '32'],
                              ['Saranac', 'Crumbles', '18'],
                              ['Ionia', 'Raw', '22'],
                            ].map(([site, product, tons], i) => (
                              <tr key={i}>
                                <td style={{ padding: '6px 8px', borderBottom: '1px solid #1a1a1a' }}>{site}</td>
                                <td style={{ padding: '6px 8px', borderBottom: '1px solid #1a1a1a' }}>{product}</td>
                                <td style={{ padding: '6px 8px', borderBottom: '1px solid #1a1a1a', textAlign: 'right' }}>{tons}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    color: '#666',
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>📊</div>
                    <div>Select a dashboard from the sidebar</div>
                    <div style={{ fontSize: '12px', marginTop: '8px', color: '#444' }}>
                      or ask Claude to create one
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sql' && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                {/* SQL Editor */}
                <div style={{
                  flex: 1,
                  padding: '16px',
                  backgroundColor: '#0a0a0a',
                }}>
                  <textarea
                    defaultValue={`SELECT 
  site,
  SUM(tons) as total_tons,
  AVG(shrink_pct) as avg_shrink
FROM production_daily
WHERE date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY site
ORDER BY total_tons DESC;`}
                    style={{
                      width: '100%',
                      height: '200px',
                      backgroundColor: '#111',
                      border: '1px solid #333',
                      borderRadius: '6px',
                      padding: '16px',
                      color: '#e0e0e0',
                      fontSize: '13px',
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      outline: 'none',
                    }}
                  />
                  <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                    <button style={{
                      backgroundColor: '#10b981',
                      border: 'none',
                      color: '#000',
                      padding: '8px 20px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}>
                      ▶ Run Query
                    </button>
                    <button style={{
                      backgroundColor: '#1a1a1a',
                      border: '1px solid #333',
                      color: '#888',
                      padding: '8px 16px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}>
                      Format
                    </button>
                    <button style={{
                      backgroundColor: '#1a1a1a',
                      border: '1px solid #333',
                      color: '#888',
                      padding: '8px 16px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}>
                      Explain
                    </button>
                  </div>
                </div>

                {/* Results */}
                <div style={{
                  borderTop: '1px solid #252525',
                  padding: '16px',
                  backgroundColor: '#0f0f0f',
                }}>
                  <div style={{
                    fontSize: '11px',
                    color: '#666',
                    marginBottom: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}>
                    <span>Results: 3 rows • 45ms</span>
                    <span>Export: CSV | JSON | Parquet</span>
                  </div>
                  <table style={{
                    width: '100%',
                    fontSize: '12px',
                    borderCollapse: 'collapse',
                    backgroundColor: '#111',
                    borderRadius: '4px',
                    overflow: 'hidden',
                  }}>
                    <thead>
                      <tr style={{ backgroundColor: '#1a1a1a' }}>
                        <th style={{ padding: '10px 12px', textAlign: 'left', color: '#888', fontWeight: 500 }}>site</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right', color: '#888', fontWeight: 500 }}>total_tons</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right', color: '#888', fontWeight: 500 }}>avg_shrink</th>
                      </tr>
                    </thead>
                    <tbody style={{ color: '#ccc' }}>
                      {[
                        ['Saranac', '142.5', '10.2'],
                        ['Coldwater', '98.3', '11.8'],
                        ['Ionia', '67.1', '9.5'],
                      ].map(([site, tons, shrink], i) => (
                        <tr key={i} style={{ borderTop: '1px solid #252525' }}>
                          <td style={{ padding: '10px 12px' }}>{site}</td>
                          <td style={{ padding: '10px 12px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{tons}</td>
                          <td style={{ padding: '10px 12px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{shrink}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right Panel - Lore */}
        <aside style={{
          width: '280px',
          backgroundColor: '#0f0f0f',
          borderLeft: '1px solid #252525',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}>
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid #252525',
            fontSize: '11px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            color: '#666',
          }}>
            📚 Lore
          </div>
          <div style={{ flex: 1, overflow: 'auto', padding: '12px' }}>
            <div style={{
              padding: '12px',
              backgroundColor: '#111',
              borderRadius: '6px',
              marginBottom: '8px',
              border: '1px solid #252525',
            }}>
              <div style={{ fontSize: '12px', color: '#ccc', marginBottom: '8px', fontWeight: 500 }}>
                fertilizer-ops.md
              </div>
              <div style={{ fontSize: '11px', color: '#888', lineHeight: 1.5 }}>
                Defines: 4-3-2 Pellets, Crumbles, Raw Compost, Tons Out, Shrink, Uptime metrics...
              </div>
            </div>
            <div style={{
              padding: '12px',
              backgroundColor: '#111',
              borderRadius: '6px',
              marginBottom: '8px',
              border: '1px solid #252525',
            }}>
              <div style={{ fontSize: '12px', color: '#ccc', marginBottom: '8px', fontWeight: 500 }}>
                dealer-network.md
              </div>
              <div style={{ fontSize: '11px', color: '#888', lineHeight: 1.5 }}>
                Defines: Turf/Ag dealers, Gold/Silver/Bronze tiers, territories...
              </div>
            </div>
            <div style={{
              padding: '12px',
              backgroundColor: '#111',
              borderRadius: '6px',
              border: '1px solid #252525',
            }}>
              <div style={{ fontSize: '12px', color: '#ccc', marginBottom: '8px', fontWeight: 500 }}>
                data-dictionary.md
              </div>
              <div style={{ fontSize: '11px', color: '#888', lineHeight: 1.5 }}>
                Table schemas, column definitions, common joins...
              </div>
            </div>
          </div>
          <div style={{
            padding: '12px',
            borderTop: '1px solid #252525',
          }}>
            <button style={{
              width: '100%',
              backgroundColor: '#1a1a1a',
              border: '1px solid #333',
              color: '#888',
              padding: '8px',
              borderRadius: '4px',
              fontSize: '11px',
              cursor: 'pointer',
            }}>
              + Add Lore File
            </button>
          </div>
        </aside>
      </div>

      {/* Status Bar */}
      <footer style={{
        height: '24px',
        backgroundColor: '#111',
        borderTop: '1px solid #252525',
        display: 'flex',
        alignItems: 'center',
        padding: '0 12px',
        fontSize: '10px',
        color: '#555',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', gap: '16px' }}>
          <span>DuckDB 1.1.0</span>
          <span>•</span>
          <span>4 sources</span>
          <span>•</span>
          <span>4 dashboards</span>
          <span>•</span>
          <span>3 lore files</span>
        </div>
        <div>
          Memory: 124MB • CPU: 2%
        </div>
      </footer>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        ::-webkit-scrollbar-track {
          background: #0a0a0a;
        }
        
        ::-webkit-scrollbar-thumb {
          background: #333;
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: #444;
        }
        
        details[open] summary span:first-child {
          transform: rotate(90deg);
          display: inline-block;
        }
        
        input::placeholder {
          color: #555;
        }
        
        button:hover {
          filter: brightness(1.1);
        }
        
        button:active {
          filter: brightness(0.95);
        }
      `}</style>
    </div>
  );
};

export default LoreBIMockup;
