/**
 * Wave 11 translations (auto-built by build-wave11-translations.mjs).
 * Curated titles; body via per-language phrase maps.
 */
export const WAVE11_T = {
  "es": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Pedido rápido",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Inicie sesión with a user that can access Pedido rápido.",
            "Toque Pedido rápido in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Pedido rápido screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Revise scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a tipo de pago without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Elija a tipo de pago and amount in the quick checkout panel.",
            "Toque Complete to settle, or open full Payment when you need tax/descuento/tip editors."
          ],
          "caption": "Pedido rápido cart and checkout panel.",
          "fields": [
            {
              "name": "Tipo de pago",
              "effect": "Tender method for this sale (Cash, Card, Puntos, Remoto when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Pedido rápido",
      "intro": "Pedido rápido (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Active the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Abra Ajustes and find the Pantalla del cliente card.",
            "Active the display and optionally configure idle media / ads.",
            "Copy the URL de emparejamiento (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Pedido rápido when available."
          ],
          "caption": "Pantalla del cliente Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the URL de emparejamiento on the second monitor or tablet.",
            "Agregue items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Pantalla del cliente",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Configure ads and pairing in Settings, then open /customer-display with the URL de emparejamiento."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Inicie sesión on a screen where the assistant widget is allowed.",
            "Toque the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "Asistente de IA",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Abra Ajustes → License.",
            "Revise status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Licencia",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Abra Manage → QR Ordering.",
            "Active self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "Pedidos QR / auto-pedido",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Disponibilidad panel",
          "steps": [
            "Abra Manage → Disponibilidad.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Pedido rápido hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Disponibilidad maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Disponibilidad de artículos",
      "intro": "Manage → Disponibilidad controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Alertas de seguridad panel",
          "steps": [
            "Abra Manage → Alertas de seguridad.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Alertas de seguridad list.",
          "fields": []
        }
      },
      "title": "Alertas de seguridad",
      "intro": "Manage → Alertas de seguridad lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Abra Manage → Publicación de catálogo when the tab is visible.",
            "Revise pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Publicación de catálogo panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Publicación de catálogo",
      "intro": "Manage → Publicación de catálogo (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Unidades",
          "steps": [
            "Abra Inventario → Unidades.",
            "Agregue units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, recetas, and purchase lines."
          ],
          "caption": "Unidades master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Toque Agregue on the Unidades tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Proveedores",
          "steps": [
            "Abra Inventario → Proveedores.",
            "Agregue vendor name and contact details.",
            "Link proveedors on purchase orders and items."
          ],
          "caption": "Proveedores master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Toque Agregue on the Proveedores tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit proveedor modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required proveedor name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Unidades y proveedores",
      "intro": "Inventory master data: units of measure and proveedors used on items, purchases, and producción. Cree these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Paso 1 — Agregue a impresora in Manage",
          "steps": [
            "Abra Manage → Impresoras.",
            "Agregue a impresora with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Impresoras — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored impresora record reused by cocinas and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Paso 2 — Print settings (document types)",
          "steps": [
            "Abra Manage → Print settings.",
            "Configure Temp, Final, Cocina, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Paso 3 — Attach impresora to a cocina",
          "steps": [
            "Abra Manage → Cocinas and edit (or create) a cocina.",
            "Assign the impresora for cocina tickets.",
            "Confirme categories/dishes route to this cocina."
          ],
          "caption": "Cocina form with impresora attached.",
          "fields": [
            {
              "name": "Impresora",
              "effect": "Cocina KOT device; uses the Manage impresora record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Paso 4 — Assign print types in Settings",
          "steps": [
            "Abra Ajustes → Default impresoras.",
            "Optionally enable system impresoras for this browser.",
            "Assign impresoras for temp, final, refund, delivery, and summary for this terminal/user.",
            "Guarde."
          ],
          "caption": "Settings → impresoras assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical impresora handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Paso 5 — Verify with KOT or bill",
          "steps": [
            "Abra Menú, add a dish that routes to the cocina, tap To cocina — confirm KOT prints.",
            "Or open Payment and print temp / complete for recibo final.",
            "If nothing prints, re-check cocina impresora, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to cocina or print bill.",
          "fields": []
        }
      },
      "title": "Cómo: Impresoras de extremo a extremo",
      "intro": "Cree impresoras in Manage, define print layouts, attach impresoras to cocinas, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Impresoras and print settings, Cocinas, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Paso 1 — Cree cocina and flujo de trabajo",
          "steps": [
            "Manage → Cocinas → Agregue cocina (name, impresora).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the flujo de trabajo to the cocina."
          ],
          "caption": "Cocina and flujo de trabajo setup.",
          "fields": []
        },
        "step-route": {
          "title": "Paso 2 — Route categories or dishes",
          "steps": [
            "On the cocina (or dish/category), assign which items print/route here.",
            "Recargar caché on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the cocina.",
          "fields": []
        },
        "step-board": {
          "title": "Paso 3 — Complete a ticket on the board",
          "steps": [
            "From Menu, send an item To cocina.",
            "Open Cocina in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Cocina board with a live ticket.",
          "fields": []
        }
      },
      "title": "Cómo: Estaciones de cocina",
      "intro": "Cree a cocina, define flujo de trabajo stages, assign menu routing and impresoras, then run a ticket on the Cocina board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Paso 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Recargar caché."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Paso 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Paso 3 — Order and pay",
          "steps": [
            "Toque a table, enter covers if prompted, add dishes.",
            "To cocina and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "Cómo: Pisos y servicio en mesa",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Paso 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Active modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Paso 2 — User, PIN, shift",
          "steps": [
            "Users tab → Agregue user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Paso 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Confirme sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "Cómo: Usuarios y roles",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Paso 1 — Tipo de pago + gateway",
          "steps": [
            "Manage → Tipo de pagos → Agregue kind Remoto.",
            "Elija gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/descuentos if the type requires them."
          ],
          "caption": "Remoto tipo de pago in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Paso 2 — Take payment on a check",
          "steps": [
            "Abra Pago on an order.",
            "Seleccione the Remoto type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Remoto tender on the payment screen.",
          "fields": []
        }
      },
      "title": "Cómo: Pagos remotos",
      "intro": "Configure a Remoto tipo de pago with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Paso 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Cree a descuento category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Paso 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Agregue code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Complete payment; check descuento reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "Cómo: Descuentos y cupones",
      "intro": "Cree descuento rules and permissions, add a cupón, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Paso 1 — Configure QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Paso 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "Cómo: Pedidos QR",
      "intro": "Configure QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Paso 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Paso 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Abra Cierre — count cash, expenses, payments.",
            "Save draft or Complete when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "Cómo: Ciclo de cierre",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Paso 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Paso 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "Cómo: Propinas y distribución",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Paso 1 — Delivery settings and areas",
          "steps": [
            "Abra Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Paso 2 — Delivery order and print",
          "steps": [
            "Cree a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "Cómo: Delivery",
      "intro": "Configure delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Paso 1 — Active and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Paso 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "Cómo: Integraciones fiscales",
      "intro": "Active FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Se degrada con gracia cuando los proveedores están apagados."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Paso 1 — Master data and receta",
          "steps": [
            "Inventory → Unidades / Proveedores / Items.",
            "Recipes → create receta linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Paso 2 — Production and conciliación",
          "steps": [
            "Production → run a batch; review history.",
            "Cocina conciliación → generate, count, verify."
          ],
          "caption": "Production run and conciliación.",
          "fields": []
        }
      },
      "title": "Cómo: De receta a producción",
      "intro": "Unidades/proveedors/items → receta → producción run → cocina conciliación."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Paso 1 — Organization and empleado",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Agregue with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Paso 2 — Attendance to nómina run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "Cómo: De contratación a nómina",
      "intro": "Cost center → empleado → pay profile/rules → asistencia → nómina period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Paso 1 — Settings and ads",
          "steps": [
            "Settings → Pantalla del cliente → enable, configure idle ads.",
            "Copy URL de emparejamiento."
          ],
          "caption": "Pantalla del cliente settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Paso 2 — Pair and show cart",
          "steps": [
            "Open URL de emparejamiento on the second browser/monitor.",
            "Agregue items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "Cómo: Pantalla del cliente",
      "intro": "Active customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Retener and fire",
          "intro": "Retener keeps selected new lines from cocina until you fire them. Enviar sends held lines to cocina flujo de trabajos/print.",
          "steps": [
            "Seleccione one or more new cart lines.",
            "Toque Retener to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Enviar to send to cocina."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Retener",
              "effect": "Marks selected new lines as held; skips cocina send until fire."
            },
            {
              "name": "Enviar",
              "effect": "Sends held lines to cocina stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Seleccione lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to cocina (KOT)",
          "intro": "To cocina saves the order and routes new (non-held) lines to cocina impresoras and boards.",
          "steps": [
            "Confirme lines and seats.",
            "Toque To cocina.",
            "New lines print/route per cocina assignment; you return to the floor when tables are used."
          ],
          "caption": "To cocina action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Puntos tender",
          "intro": "When a Puntos tipo de pago exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Abra Pago and select the Puntos tipo de pago.",
            "Enter or confirm the points amount / value to redeem.",
            "Complete remaining balance with another tender if needed."
          ],
          "caption": "Puntos tipo de pago on the tender panel.",
          "fields": [
            {
              "name": "Puntos type",
              "effect": "Tipo de pago with kind Puntos; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Remoto / Nano payments",
          "intro": "Remoto tipo de pagos open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Seleccione a Remoto tipo de pago configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Remoto payment / Nano QR flow.",
          "fields": [
            {
              "name": "Remoto type",
              "effect": "Tipo de pago kind Remoto with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip recibo final",
          "intro": "Print options can skip the recibo final print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Configure Settings → Print options (skip recibo final) if available.",
            "Complete payment as usual.",
            "Final receipt does not print when the option is enabled; temp/cocina prints still follow their rules."
          ],
          "caption": "Complete payment with print-options affecting recibo final.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Abra Ajustes → Backup / restore.",
            "Cree a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Recargar caché after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Elija restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Configure PLU length, weight/price embedded barcode rules for Pedido rápido scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Pantalla del cliente",
          "steps": [
            "Open Pantalla del cliente (see Pantalla del cliente chapter for full pairing steps).",
            "Active and copy the URL de emparejamiento for the second screen."
          ],
          "caption": "Pantalla del cliente Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Confirme POS mode and scale barcode for retail terminals.",
            "Document which devices use Pedido rápido vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Complete the normal cash and payment sections.",
            "Revise any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Abra Reloj for the user/session.",
            "Agregue a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Abra Cuentas → Customer statement.",
            "Seleccione account code / customer and date range.",
            "Revise lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a proveedor account.",
          "steps": [
            "Abra Cuentas → Supplier statement.",
            "Seleccione proveedor account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and proveedors",
          "intro": "Item forms depend on Unidades and Proveedores master data. Cree those first (Inventory → Unidades / Proveedores).",
          "steps": [
            "Ensure units and proveedors exist (see Unidades and proveedors chapter).",
            "On the item form, pick stock unit and default proveedor when purchasing.",
            "Save — purchases and recetas resolve against these references."
          ],
          "caption": "Item form referencing units/proveedors.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Unidades master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Proveedores master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Abra Integraciones → Providers and enable FBR.",
            "Configure credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Active PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Active KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Active QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Revise internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Abra Informes from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Abra Informes with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Puntos tipo de pago",
          "steps": [
            "Abra Manage → Tipo de pagos → Add.",
            "Set kind to Puntos and configure conversion / naming.",
            "Save — Puntos appears on Payment and Pedido rápido."
          ],
          "caption": "Tipo de pago form with Puntos kind.",
          "fields": [
            {
              "name": "Kind: Puntos",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Remoto gateway credentials",
          "intro": "Remoto kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Agregue or edit a tipo de pago with kind Remoto.",
            "Elija gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Remoto tipo de pago credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Remoto adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the tipo de pago."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Disponibilidad, QR Ordering, Alertas de seguridad, and Publicación de catálogo (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Disponibilidad, QR Ordering, Alertas de seguridad.",
            "Open Publicación de catálogo only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "tr": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Hızlı sipariş",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Oturum açın with a user that can access Hızlı sipariş.",
            "Dokunun: Hızlı sipariş in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Hızlı sipariş screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Gözden geçirin: scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a ödeme türü without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Seçin: a ödeme türü and amount in the quick checkout panel.",
            "Dokunun: Tamamlayın: to settle, or open full Payment when you need tax/indirim/tip editors."
          ],
          "caption": "Hızlı sipariş cart and checkout panel.",
          "fields": [
            {
              "name": "Ödeme türü",
              "effect": "Tender method for this sale (Cash, Card, Puan, Uzaktan when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Hızlı sipariş",
      "intro": "Hızlı sipariş (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Etkinleştirin: the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Ayarlar’ı açın and find the Müşteri ekranı card.",
            "Etkinleştirin: the display and optionally configure idle media / ads.",
            "Copy the eşleme URL’si (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Hızlı sipariş when available."
          ],
          "caption": "Müşteri ekranı Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the eşleme URL’si on the second monitor or tablet.",
            "Ekleyin: items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Müşteri ekranı",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Yapılandırın: ads and pairing in Settings, then open /customer-display with the eşleme URL’si."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Oturum açın on a screen where the assistant widget is allowed.",
            "Dokunun: the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "YZ asistanı",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Ayarlar’ı açın → License.",
            "Gözden geçirin: status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Lisans",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Manage’i açın → QR Ordering.",
            "Etkinleştirin: self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "QR / self sipariş",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Uygunluk panel",
          "steps": [
            "Manage’i açın → Uygunluk.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Hızlı sipariş hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Uygunluk maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Ürün uygunluğu",
      "intro": "Manage → Uygunluk controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Güvenlik uyarıları panel",
          "steps": [
            "Manage’i açın → Güvenlik uyarıları.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Güvenlik uyarıları list.",
          "fields": []
        }
      },
      "title": "Güvenlik uyarıları",
      "intro": "Manage → Güvenlik uyarıları lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Manage’i açın → Katalog yayınlama when the tab is visible.",
            "Gözden geçirin: pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Katalog yayınlama panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Katalog yayınlama",
      "intro": "Manage → Katalog yayınlama (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Birimler",
          "steps": [
            "Envanter’i açın → Birimler.",
            "Ekleyin: units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, tarifs, and purchase lines."
          ],
          "caption": "Birimler master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Dokunun: Ekleyin: on the Birimler tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Tedarikçiler",
          "steps": [
            "Envanter’i açın → Tedarikçiler.",
            "Ekleyin: vendor name and contact details.",
            "Link tedarikçis on purchase orders and items."
          ],
          "caption": "Tedarikçiler master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Dokunun: Ekleyin: on the Tedarikçiler tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit tedarikçi modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required tedarikçi name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Birimler ve tedarikçiler",
      "intro": "Inventory master data: units of measure and tedarikçis used on items, purchases, and üretim. Oluşturun: these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Adım 1 — Ekleyin: a yazıcı in Manage",
          "steps": [
            "Manage’i açın → Yazıcıs.",
            "Ekleyin: a yazıcı with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Yazıcıs — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored yazıcı record reused by mutfaks and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Adım 2 — Print settings (document types)",
          "steps": [
            "Manage’i açın → Print settings.",
            "Yapılandırın: Temp, Final, Mutfak, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Adım 3 — Attach yazıcı to a mutfak",
          "steps": [
            "Manage’i açın → Mutfaks and edit (or create) a mutfak.",
            "Assign the yazıcı for mutfak tickets.",
            "Onaylayın: categories/dishes route to this mutfak."
          ],
          "caption": "Mutfak form with yazıcı attached.",
          "fields": [
            {
              "name": "Yazıcı",
              "effect": "Mutfak KOT device; uses the Manage yazıcı record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Adım 4 — Assign print types in Settings",
          "steps": [
            "Ayarlar’ı açın → Default yazıcıs.",
            "Optionally enable system yazıcıs for this browser.",
            "Assign yazıcıs for temp, final, refund, delivery, and summary for this terminal/user.",
            "Kaydedin."
          ],
          "caption": "Settings → yazıcıs assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical yazıcı handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Adım 5 — Verify with KOT or bill",
          "steps": [
            "Menü’yü açın, add a dish that routes to the mutfak, tap To mutfak — confirm KOT prints.",
            "Or open Payment and print temp / complete for son fiş.",
            "If nothing prints, re-check mutfak yazıcı, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to mutfak or print bill.",
          "fields": []
        }
      },
      "title": "Nasıl: Uçtan uca yazıcılar",
      "intro": "Oluşturun: yazıcıs in Manage, define print layouts, attach yazıcıs to mutfaks, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Yazıcıs and print settings, Mutfaks, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Adım 1 — Oluşturun: mutfak and iş akışı",
          "steps": [
            "Manage → Mutfaks → Ekleyin: mutfak (name, yazıcı).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the iş akışı to the mutfak."
          ],
          "caption": "Mutfak and iş akışı setup.",
          "fields": []
        },
        "step-route": {
          "title": "Adım 2 — Route categories or dishes",
          "steps": [
            "On the mutfak (or dish/category), assign which items print/route here.",
            "Önbelleği yenile on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the mutfak.",
          "fields": []
        },
        "step-board": {
          "title": "Adım 3 — Tamamlayın: a ticket on the board",
          "steps": [
            "From Menu, send an item To mutfak.",
            "Open Mutfak in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Mutfak board with a live ticket.",
          "fields": []
        }
      },
      "title": "Nasıl: Mutfak istasyonları",
      "intro": "Oluşturun: a mutfak, define iş akışı stages, assign menu routing and yazıcıs, then run a ticket on the Mutfak board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Adım 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Önbelleği yenile."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Adım 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Adım 3 — Order and pay",
          "steps": [
            "Dokunun: a table, enter covers if prompted, add dishes.",
            "To mutfak and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "Nasıl: Katlar ve masa servisi",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Adım 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Etkinleştirin: modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Adım 2 — User, PIN, shift",
          "steps": [
            "Users tab → Ekleyin: user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Adım 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Onaylayın: sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "Nasıl: Kullanıcılar ve roller",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Adım 1 — Ödeme türü + gateway",
          "steps": [
            "Manage → Ödeme türüs → Ekleyin: kind Uzaktan.",
            "Seçin: gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/indirims if the type requires them."
          ],
          "caption": "Uzaktan ödeme türü in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Adım 2 — Take payment on a check",
          "steps": [
            "Ödeme’yi açın on an order.",
            "Seçin: the Uzaktan type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Uzaktan tender on the payment screen.",
          "fields": []
        }
      },
      "title": "Nasıl: Uzaktan ödemeler",
      "intro": "Yapılandırın: a Uzaktan ödeme türü with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Adım 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Oluşturun: a indirim category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Adım 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Ekleyin: code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Tamamlayın: payment; check indirim reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "Nasıl: İndirimler ve kuponlar",
      "intro": "Oluşturun: indirim rules and permissions, add a kupon, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Adım 1 — Yapılandırın: QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Adım 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "Nasıl: QR sipariş",
      "intro": "Yapılandırın: QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Adım 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Adım 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Kapanış’ı açın — count cash, expenses, payments.",
            "Save draft or Tamamlayın: when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "Nasıl: Kapanış döngüsü",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Adım 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Adım 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "Nasıl: Bahşişler ve dağıtım",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Adım 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Adım 2 — Delivery order and print",
          "steps": [
            "Oluşturun: a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "Nasıl: Teslimat",
      "intro": "Yapılandırın: delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Adım 1 — Etkinleştirin: and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Adım 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "Nasıl: Mali entegrasyonlar",
      "intro": "Etkinleştirin: FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Adım 1 — Master data and tarif",
          "steps": [
            "Inventory → Birimler / Tedarikçiler / Items.",
            "Recipes → create tarif linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Adım 2 — Production and mutabakat",
          "steps": [
            "Production → run a batch; review history.",
            "Mutfak mutabakat → generate, count, verify."
          ],
          "caption": "Production run and mutabakat.",
          "fields": []
        }
      },
      "title": "Nasıl: Tarifeden üretime",
      "intro": "Birimler/tedarikçis/items → tarif → üretim run → mutfak mutabakat."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Adım 1 — Organization and çalışan",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Ekleyin: with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Adım 2 — Attendance to bordro run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "Nasıl: İşe alımdan bordroya",
      "intro": "Cost center → çalışan → pay profile/rules → devam → bordro period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Adım 1 — Settings and ads",
          "steps": [
            "Settings → Müşteri ekranı → enable, configure idle ads.",
            "Copy eşleme URL’si."
          ],
          "caption": "Müşteri ekranı settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Adım 2 — Pair and show cart",
          "steps": [
            "Open eşleme URL’si on the second browser/monitor.",
            "Ekleyin: items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "Nasıl: Müşteri ekranı",
      "intro": "Etkinleştirin: customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Beklet and fire",
          "intro": "Beklet keeps selected new lines from mutfak until you fire them. Gönder sends held lines to mutfak iş akışıs/print.",
          "steps": [
            "Seçin: one or more new cart lines.",
            "Dokunun: Beklet to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Gönder to send to mutfak."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Beklet",
              "effect": "Marks selected new lines as held; skips mutfak send until fire."
            },
            {
              "name": "Gönder",
              "effect": "Sends held lines to mutfak stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Seçin: lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to mutfak (KOT)",
          "intro": "To mutfak saves the order and routes new (non-held) lines to mutfak yazıcıs and boards.",
          "steps": [
            "Onaylayın: lines and seats.",
            "Dokunun: To mutfak.",
            "New lines print/route per mutfak assignment; you return to the floor when tables are used."
          ],
          "caption": "To mutfak action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Puan tender",
          "intro": "When a Puan ödeme türü exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Ödeme’yi açın and select the Puan ödeme türü.",
            "Enter or confirm the points amount / value to redeem.",
            "Tamamlayın: remaining balance with another tender if needed."
          ],
          "caption": "Puan ödeme türü on the tender panel.",
          "fields": [
            {
              "name": "Puan type",
              "effect": "Ödeme türü with kind Puan; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Uzaktan / Nano payments",
          "intro": "Uzaktan ödeme türüs open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Seçin: a Uzaktan ödeme türü configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Uzaktan payment / Nano QR flow.",
          "fields": [
            {
              "name": "Uzaktan type",
              "effect": "Ödeme türü kind Uzaktan with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip son fiş",
          "intro": "Print options can skip the son fiş print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Yapılandırın: Settings → Print options (skip son fiş) if available.",
            "Tamamlayın: payment as usual.",
            "Final receipt does not print when the option is enabled; temp/mutfak prints still follow their rules."
          ],
          "caption": "Tamamlayın: payment with print-options affecting son fiş.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Ayarlar’ı açın → Backup / restore.",
            "Oluşturun: a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Önbelleği yenile after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Seçin: restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Yapılandırın: PLU length, weight/price embedded barcode rules for Hızlı sipariş scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Müşteri ekranı",
          "steps": [
            "Open Müşteri ekranı (see Müşteri ekranı chapter for full pairing steps).",
            "Etkinleştirin: and copy the eşleme URL’si for the second screen."
          ],
          "caption": "Müşteri ekranı Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Onaylayın: POS mode and scale barcode for retail terminals.",
            "Document which devices use Hızlı sipariş vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Tamamlayın: the normal cash and payment sections.",
            "Gözden geçirin: any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Saat’i açın for the user/session.",
            "Ekleyin: a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Hesaplar’ı açın → Customer statement.",
            "Seçin: account code / customer and date range.",
            "Gözden geçirin: lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a tedarikçi account.",
          "steps": [
            "Hesaplar’ı açın → Supplier statement.",
            "Seçin: tedarikçi account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and tedarikçis",
          "intro": "Item forms depend on Birimler and Tedarikçiler master data. Oluşturun: those first (Inventory → Birimler / Tedarikçiler).",
          "steps": [
            "Ensure units and tedarikçis exist (see Birimler and tedarikçis chapter).",
            "On the item form, pick stock unit and default tedarikçi when purchasing.",
            "Save — purchases and tarifs resolve against these references."
          ],
          "caption": "Item form referencing units/tedarikçis.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Birimler master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Tedarikçiler master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Entegrasyonlar’ı açın → Providers and enable FBR.",
            "Yapılandırın: credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Etkinleştirin: PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Etkinleştirin: KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Etkinleştirin: QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Gözden geçirin: internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Raporlar’ı açın from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Raporlar’ı açın with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Puan ödeme türü",
          "steps": [
            "Manage’i açın → Ödeme türüs → Add.",
            "Set kind to Puan and configure conversion / naming.",
            "Save — Puan appears on Payment and Hızlı sipariş."
          ],
          "caption": "Ödeme türü form with Puan kind.",
          "fields": [
            {
              "name": "Kind: Puan",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Uzaktan gateway credentials",
          "intro": "Uzaktan kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Ekleyin: or edit a ödeme türü with kind Uzaktan.",
            "Seçin: gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Uzaktan ödeme türü credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Uzaktan adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the ödeme türü."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Uygunluk, QR Ordering, Güvenlik uyarıları, and Katalog yayınlama (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Uygunluk, QR Ordering, Güvenlik uyarıları.",
            "Open Katalog yayınlama only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "pt-br": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Pedido rápido",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Entre with a user that can access Pedido rápido.",
            "Toque em Pedido rápido in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Pedido rápido screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Revise scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a tipo de pagamento without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Escolha a tipo de pagamento and amount in the quick checkout panel.",
            "Toque em Conclua to settle, or open full Payment when you need tax/desconto/tip editors."
          ],
          "caption": "Pedido rápido cart and checkout panel.",
          "fields": [
            {
              "name": "Tipo de pagamento",
              "effect": "Tender method for this sale (Cash, Card, Pontos, Remoto when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Pedido rápido",
      "intro": "Pedido rápido (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Ative the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Abra Configurações and find the Display do cliente card.",
            "Ative the display and optionally configure idle media / ads.",
            "Copy the URL de emparelhamento (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Pedido rápido when available."
          ],
          "caption": "Display do cliente Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the URL de emparelhamento on the second monitor or tablet.",
            "Adicione items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Display do cliente",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Configure ads and pairing in Settings, then open /customer-display with the URL de emparelhamento."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Entre on a screen where the assistant widget is allowed.",
            "Toque em the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "Assistente de IA",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Abra Configurações → License.",
            "Revise status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Licença",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Abra o Manage → QR Ordering.",
            "Ative self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "Pedidos QR / autoatendimento",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Disponibilidade panel",
          "steps": [
            "Abra o Manage → Disponibilidade.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Pedido rápido hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Disponibilidade maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Disponibilidade de itens",
      "intro": "Manage → Disponibilidade controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Alertas de segurança panel",
          "steps": [
            "Abra o Manage → Alertas de segurança.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Alertas de segurança list.",
          "fields": []
        }
      },
      "title": "Alertas de segurança",
      "intro": "Manage → Alertas de segurança lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Abra o Manage → Publicação de catálogo when the tab is visible.",
            "Revise pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Publicação de catálogo panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Publicação de catálogo",
      "intro": "Manage → Publicação de catálogo (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Unidades",
          "steps": [
            "Abra Estoque → Unidades.",
            "Adicione units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, receitas, and purchase lines."
          ],
          "caption": "Unidades master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Toque em Adicione on the Unidades tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Fornecedores",
          "steps": [
            "Abra Estoque → Fornecedores.",
            "Adicione vendor name and contact details.",
            "Link fornecedors on purchase orders and items."
          ],
          "caption": "Fornecedores master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Toque em Adicione on the Fornecedores tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit fornecedor modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required fornecedor name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Unidades e fornecedores",
      "intro": "Inventory master data: units of measure and fornecedors used on items, purchases, and produção. Crie these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Passo 1 — Adicione a impressora in Manage",
          "steps": [
            "Abra o Manage → Impressoras.",
            "Adicione a impressora with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Impressoras — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored impressora record reused by cozinhas and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Passo 2 — Print settings (document types)",
          "steps": [
            "Abra o Manage → Print settings.",
            "Configure Temp, Final, Cozinha, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Passo 3 — Attach impressora to a cozinha",
          "steps": [
            "Abra o Manage → Cozinhas and edit (or create) a cozinha.",
            "Assign the impressora for cozinha tickets.",
            "Confirme categories/dishes route to this cozinha."
          ],
          "caption": "Cozinha form with impressora attached.",
          "fields": [
            {
              "name": "Impressora",
              "effect": "Cozinha KOT device; uses the Manage impressora record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Passo 4 — Assign print types in Settings",
          "steps": [
            "Abra Configurações → Default impressoras.",
            "Optionally enable system impressoras for this browser.",
            "Assign impressoras for temp, final, refund, delivery, and summary for this terminal/user.",
            "Salve."
          ],
          "caption": "Settings → impressoras assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical impressora handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Passo 5 — Verify with KOT or bill",
          "steps": [
            "Abra Menu, add a dish that routes to the cozinha, tap To cozinha — confirm KOT prints.",
            "Or open Payment and print temp / complete for recibo final.",
            "If nothing prints, re-check cozinha impressora, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to cozinha or print bill.",
          "fields": []
        }
      },
      "title": "Como: Impressoras de ponta a ponta",
      "intro": "Crie impressoras in Manage, define print layouts, attach impressoras to cozinhas, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Impressoras and print settings, Cozinhas, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Passo 1 — Crie cozinha and fluxo de trabalho",
          "steps": [
            "Manage → Cozinhas → Adicione cozinha (name, impressora).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the fluxo de trabalho to the cozinha."
          ],
          "caption": "Cozinha and fluxo de trabalho setup.",
          "fields": []
        },
        "step-route": {
          "title": "Passo 2 — Route categories or dishes",
          "steps": [
            "On the cozinha (or dish/category), assign which items print/route here.",
            "Recarregar cache on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the cozinha.",
          "fields": []
        },
        "step-board": {
          "title": "Passo 3 — Conclua a ticket on the board",
          "steps": [
            "From Menu, send an item To cozinha.",
            "Open Cozinha in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Cozinha board with a live ticket.",
          "fields": []
        }
      },
      "title": "Como: Estações de cozinha",
      "intro": "Crie a cozinha, define fluxo de trabalho stages, assign menu routing and impressoras, then run a ticket on the Cozinha board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Passo 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Recarregar cache."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Passo 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Passo 3 — Order and pay",
          "steps": [
            "Toque em a table, enter covers if prompted, add dishes.",
            "To cozinha and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "Como: Andares e salão",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Passo 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Ative modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Passo 2 — User, PIN, shift",
          "steps": [
            "Users tab → Adicione user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Passo 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Confirme sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "Como: Usuários e funções",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Passo 1 — Tipo de pagamento + gateway",
          "steps": [
            "Manage → Tipo de pagamentos → Adicione kind Remoto.",
            "Escolha gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/descontos if the type requires them."
          ],
          "caption": "Remoto tipo de pagamento in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Passo 2 — Take payment on a check",
          "steps": [
            "Abra Pagamento on an order.",
            "Selecione the Remoto type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Remoto tender on the payment screen.",
          "fields": []
        }
      },
      "title": "Como: Pagamentos remotos",
      "intro": "Configure a Remoto tipo de pagamento with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Passo 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Crie a desconto category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Passo 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Adicione code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Conclua payment; check desconto reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "Como: Descontos e cupons",
      "intro": "Crie desconto rules and permissions, add a cupom, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Passo 1 — Configure QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Passo 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "Como: Pedidos QR",
      "intro": "Configure QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Passo 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Passo 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Abra Fechamento — count cash, expenses, payments.",
            "Save draft or Conclua when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "Como: Ciclo de fechamento",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Passo 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Passo 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "Como: Gorjetas e distribuição",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Passo 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Passo 2 — Delivery order and print",
          "steps": [
            "Crie a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "Como: Delivery",
      "intro": "Configure delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Passo 1 — Ative and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Passo 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "Como: Integrações fiscais",
      "intro": "Ative FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Passo 1 — Master data and receita",
          "steps": [
            "Inventory → Unidades / Fornecedores / Items.",
            "Recipes → create receita linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Passo 2 — Production and reconciliação",
          "steps": [
            "Production → run a batch; review history.",
            "Cozinha reconciliação → generate, count, verify."
          ],
          "caption": "Production run and reconciliação.",
          "fields": []
        }
      },
      "title": "Como: Da receita à produção",
      "intro": "Unidades/fornecedors/items → receita → produção run → cozinha reconciliação."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Passo 1 — Organization and funcionário",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Adicione with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Passo 2 — Attendance to folha de pagamento run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "Como: Da contratação à folha",
      "intro": "Cost center → funcionário → pay profile/rules → frequência → folha de pagamento period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Passo 1 — Settings and ads",
          "steps": [
            "Settings → Display do cliente → enable, configure idle ads.",
            "Copy URL de emparelhamento."
          ],
          "caption": "Display do cliente settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Passo 2 — Pair and show cart",
          "steps": [
            "Open URL de emparelhamento on the second browser/monitor.",
            "Adicione items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "Como: Display do cliente",
      "intro": "Ative customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Reter and fire",
          "intro": "Reter keeps selected new lines from cozinha until you fire them. Enviar sends held lines to cozinha fluxo de trabalhos/print.",
          "steps": [
            "Selecione one or more new cart lines.",
            "Toque em Reter to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Enviar to send to cozinha."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Reter",
              "effect": "Marks selected new lines as held; skips cozinha send until fire."
            },
            {
              "name": "Enviar",
              "effect": "Sends held lines to cozinha stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Selecione lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to cozinha (KOT)",
          "intro": "To cozinha saves the order and routes new (non-held) lines to cozinha impressoras and boards.",
          "steps": [
            "Confirme lines and seats.",
            "Toque em To cozinha.",
            "New lines print/route per cozinha assignment; you return to the floor when tables are used."
          ],
          "caption": "To cozinha action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Pontos tender",
          "intro": "When a Pontos tipo de pagamento exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Abra Pagamento and select the Pontos tipo de pagamento.",
            "Enter or confirm the points amount / value to redeem.",
            "Conclua remaining balance with another tender if needed."
          ],
          "caption": "Pontos tipo de pagamento on the tender panel.",
          "fields": [
            {
              "name": "Pontos type",
              "effect": "Tipo de pagamento with kind Pontos; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Remoto / Nano payments",
          "intro": "Remoto tipo de pagamentos open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Selecione a Remoto tipo de pagamento configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Remoto payment / Nano QR flow.",
          "fields": [
            {
              "name": "Remoto type",
              "effect": "Tipo de pagamento kind Remoto with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip recibo final",
          "intro": "Print options can skip the recibo final print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Configure Settings → Print options (skip recibo final) if available.",
            "Conclua payment as usual.",
            "Final receipt does not print when the option is enabled; temp/cozinha prints still follow their rules."
          ],
          "caption": "Conclua payment with print-options affecting recibo final.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Abra Configurações → Backup / restore.",
            "Crie a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Recarregar cache after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Escolha restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Configure PLU length, weight/price embedded barcode rules for Pedido rápido scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Display do cliente",
          "steps": [
            "Open Display do cliente (see Display do cliente chapter for full pairing steps).",
            "Ative and copy the URL de emparelhamento for the second screen."
          ],
          "caption": "Display do cliente Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Confirme POS mode and scale barcode for retail terminals.",
            "Document which devices use Pedido rápido vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Conclua the normal cash and payment sections.",
            "Revise any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Abra Ponto for the user/session.",
            "Adicione a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Abra Contas → Customer statement.",
            "Selecione account code / customer and date range.",
            "Revise lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a fornecedor account.",
          "steps": [
            "Abra Contas → Supplier statement.",
            "Selecione fornecedor account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and fornecedors",
          "intro": "Item forms depend on Unidades and Fornecedores master data. Crie those first (Inventory → Unidades / Fornecedores).",
          "steps": [
            "Ensure units and fornecedors exist (see Unidades and fornecedors chapter).",
            "On the item form, pick stock unit and default fornecedor when purchasing.",
            "Save — purchases and receitas resolve against these references."
          ],
          "caption": "Item form referencing units/fornecedors.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Unidades master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Fornecedores master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Abra Integrações → Providers and enable FBR.",
            "Configure credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Ative PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Ative KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Ative QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Revise internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Abra Relatórios from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Abra Relatórios with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Pontos tipo de pagamento",
          "steps": [
            "Abra o Manage → Tipo de pagamentos → Add.",
            "Set kind to Pontos and configure conversion / naming.",
            "Save — Pontos appears on Payment and Pedido rápido."
          ],
          "caption": "Tipo de pagamento form with Pontos kind.",
          "fields": [
            {
              "name": "Kind: Pontos",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Remoto gateway credentials",
          "intro": "Remoto kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Adicione or edit a tipo de pagamento with kind Remoto.",
            "Escolha gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Remoto tipo de pagamento credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Remoto adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the tipo de pagamento."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Disponibilidade, QR Ordering, Alertas de segurança, and Publicação de catálogo (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Disponibilidade, QR Ordering, Alertas de segurança.",
            "Open Publicação de catálogo only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "fr": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Commande rapide",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Connectez-vous with a user that can access Commande rapide.",
            "Touchez Commande rapide in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Commande rapide screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Examinez scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a type de paiement without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Choisissez a type de paiement and amount in the quick checkout panel.",
            "Touchez Terminez to settle, or open full Payment when you need tax/remise/tip editors."
          ],
          "caption": "Commande rapide cart and checkout panel.",
          "fields": [
            {
              "name": "Type de paiement",
              "effect": "Tender method for this sale (Cash, Card, Points, Distant when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Commande rapide",
      "intro": "Commande rapide (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Activez the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Ouvrez Paramètres and find the Affichage client card.",
            "Activez the display and optionally configure idle media / ads.",
            "Copy the URL d’appairage (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Commande rapide when available."
          ],
          "caption": "Affichage client Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the URL d’appairage on the second monitor or tablet.",
            "Ajoutez items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Affichage client",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Configurez ads and pairing in Settings, then open /customer-display with the URL d’appairage."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Connectez-vous on a screen where the assistant widget is allowed.",
            "Touchez the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "Assistant IA",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Ouvrez Paramètres → License.",
            "Examinez status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Licence",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Ouvrez Manage → QR Ordering.",
            "Activez self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "Commande QR / libre-service",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Disponibilité panel",
          "steps": [
            "Ouvrez Manage → Disponibilité.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Commande rapide hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Disponibilité maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Disponibilité des articles",
      "intro": "Manage → Disponibilité controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Alertes de sécurité panel",
          "steps": [
            "Ouvrez Manage → Alertes de sécurité.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Alertes de sécurité list.",
          "fields": []
        }
      },
      "title": "Alertes de sécurité",
      "intro": "Manage → Alertes de sécurité lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Ouvrez Manage → Publication du catalogue when the tab is visible.",
            "Examinez pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Publication du catalogue panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Publication du catalogue",
      "intro": "Manage → Publication du catalogue (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Unités",
          "steps": [
            "Ouvrez Stocks → Unités.",
            "Ajoutez units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, recettes, and purchase lines."
          ],
          "caption": "Unités master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Touchez Ajoutez on the Unités tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Fournisseurs",
          "steps": [
            "Ouvrez Stocks → Fournisseurs.",
            "Ajoutez vendor name and contact details.",
            "Link fournisseurs on purchase orders and items."
          ],
          "caption": "Fournisseurs master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Touchez Ajoutez on the Fournisseurs tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit fournisseur modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required fournisseur name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Unités et fournisseurs",
      "intro": "Inventory master data: units of measure and fournisseurs used on items, purchases, and production. Créez these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Étape 1 — Ajoutez a imprimante in Manage",
          "steps": [
            "Ouvrez Manage → Imprimantes.",
            "Ajoutez a imprimante with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Imprimantes — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored imprimante record reused by cuisines and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Étape 2 — Print settings (document types)",
          "steps": [
            "Ouvrez Manage → Print settings.",
            "Configurez Temp, Final, Cuisine, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Étape 3 — Attach imprimante to a cuisine",
          "steps": [
            "Ouvrez Manage → Cuisines and edit (or create) a cuisine.",
            "Assign the imprimante for cuisine tickets.",
            "Confirmez categories/dishes route to this cuisine."
          ],
          "caption": "Cuisine form with imprimante attached.",
          "fields": [
            {
              "name": "Imprimante",
              "effect": "Cuisine KOT device; uses the Manage imprimante record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Étape 4 — Assign print types in Settings",
          "steps": [
            "Ouvrez Paramètres → Default imprimantes.",
            "Optionally enable system imprimantes for this browser.",
            "Assign imprimantes for temp, final, refund, delivery, and summary for this terminal/user.",
            "Enregistrez."
          ],
          "caption": "Settings → imprimantes assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical imprimante handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Étape 5 — Verify with KOT or bill",
          "steps": [
            "Ouvrez Menu, add a dish that routes to the cuisine, tap To cuisine — confirm KOT prints.",
            "Or open Payment and print temp / complete for reçu final.",
            "If nothing prints, re-check cuisine imprimante, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to cuisine or print bill.",
          "fields": []
        }
      },
      "title": "Comment : Imprimantes de bout en bout",
      "intro": "Créez imprimantes in Manage, define print layouts, attach imprimantes to cuisines, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Imprimantes and print settings, Cuisines, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Étape 1 — Créez cuisine and workflow",
          "steps": [
            "Manage → Cuisines → Ajoutez cuisine (name, imprimante).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the workflow to the cuisine."
          ],
          "caption": "Cuisine and workflow setup.",
          "fields": []
        },
        "step-route": {
          "title": "Étape 2 — Route categories or dishes",
          "steps": [
            "On the cuisine (or dish/category), assign which items print/route here.",
            "Recharger le cache on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the cuisine.",
          "fields": []
        },
        "step-board": {
          "title": "Étape 3 — Terminez a ticket on the board",
          "steps": [
            "From Menu, send an item To cuisine.",
            "Open Cuisine in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Cuisine board with a live ticket.",
          "fields": []
        }
      },
      "title": "Comment : Stations cuisine",
      "intro": "Créez a cuisine, define workflow stages, assign menu routing and imprimantes, then run a ticket on the Cuisine board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Étape 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Recharger le cache."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Étape 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Étape 3 — Order and pay",
          "steps": [
            "Touchez a table, enter covers if prompted, add dishes.",
            "To cuisine and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "Comment : Étages et service à table",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Étape 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Activez modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Étape 2 — User, PIN, shift",
          "steps": [
            "Users tab → Ajoutez user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Étape 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Confirmez sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "Comment : Utilisateurs et rôles",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Étape 1 — Type de paiement + gateway",
          "steps": [
            "Manage → Type de paiements → Ajoutez kind Distant.",
            "Choisissez gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/remises if the type requires them."
          ],
          "caption": "Distant type de paiement in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Étape 2 — Take payment on a check",
          "steps": [
            "Ouvrez Paiement on an order.",
            "Sélectionnez the Distant type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Distant tender on the payment screen.",
          "fields": []
        }
      },
      "title": "Comment : Paiements distants",
      "intro": "Configurez a Distant type de paiement with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Étape 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Créez a remise category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Étape 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Ajoutez code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Terminez payment; check remise reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "Comment : Remises et coupons",
      "intro": "Créez remise rules and permissions, add a coupon, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Étape 1 — Configurez QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Étape 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "Comment : Commande QR",
      "intro": "Configurez QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Étape 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Étape 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Ouvrez Clôture — count cash, expenses, payments.",
            "Save draft or Terminez when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "Comment : Cycle de clôture",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Étape 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Étape 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "Comment : Pourboires et répartition",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Étape 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Étape 2 — Delivery order and print",
          "steps": [
            "Créez a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "Comment : Livraison",
      "intro": "Configurez delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Étape 1 — Activez and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Étape 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "Comment : Intégrations fiscales",
      "intro": "Activez FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Étape 1 — Master data and recette",
          "steps": [
            "Inventory → Unités / Fournisseurs / Items.",
            "Recipes → create recette linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Étape 2 — Production and réconciliation",
          "steps": [
            "Production → run a batch; review history.",
            "Cuisine réconciliation → generate, count, verify."
          ],
          "caption": "Production run and réconciliation.",
          "fields": []
        }
      },
      "title": "Comment : De la recette à la production",
      "intro": "Unités/fournisseurs/items → recette → production run → cuisine réconciliation."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Étape 1 — Organization and employé",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Ajoutez with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Étape 2 — Attendance to paie run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "Comment : De l’embauche à la paie",
      "intro": "Cost center → employé → pay profile/rules → présence → paie period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Étape 1 — Settings and ads",
          "steps": [
            "Settings → Affichage client → enable, configure idle ads.",
            "Copy URL d’appairage."
          ],
          "caption": "Affichage client settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Étape 2 — Pair and show cart",
          "steps": [
            "Open URL d’appairage on the second browser/monitor.",
            "Ajoutez items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "Comment : Affichage client",
      "intro": "Activez customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Mettre en attente and fire",
          "intro": "Mettre en attente keeps selected new lines from cuisine until you fire them. Envoyer sends held lines to cuisine workflows/print.",
          "steps": [
            "Sélectionnez one or more new cart lines.",
            "Touchez Mettre en attente to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Envoyer to send to cuisine."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Mettre en attente",
              "effect": "Marks selected new lines as held; skips cuisine send until fire."
            },
            {
              "name": "Envoyer",
              "effect": "Sends held lines to cuisine stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Sélectionnez lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to cuisine (KOT)",
          "intro": "To cuisine saves the order and routes new (non-held) lines to cuisine imprimantes and boards.",
          "steps": [
            "Confirmez lines and seats.",
            "Touchez To cuisine.",
            "New lines print/route per cuisine assignment; you return to the floor when tables are used."
          ],
          "caption": "To cuisine action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Points tender",
          "intro": "When a Points type de paiement exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Ouvrez Paiement and select the Points type de paiement.",
            "Enter or confirm the points amount / value to redeem.",
            "Terminez remaining balance with another tender if needed."
          ],
          "caption": "Points type de paiement on the tender panel.",
          "fields": [
            {
              "name": "Points type",
              "effect": "Type de paiement with kind Points; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Distant / Nano payments",
          "intro": "Distant type de paiements open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Sélectionnez a Distant type de paiement configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Distant payment / Nano QR flow.",
          "fields": [
            {
              "name": "Distant type",
              "effect": "Type de paiement kind Distant with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip reçu final",
          "intro": "Print options can skip the reçu final print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Configurez Settings → Print options (skip reçu final) if available.",
            "Terminez payment as usual.",
            "Final receipt does not print when the option is enabled; temp/cuisine prints still follow their rules."
          ],
          "caption": "Terminez payment with print-options affecting reçu final.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Ouvrez Paramètres → Backup / restore.",
            "Créez a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Recharger le cache after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Choisissez restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Configurez PLU length, weight/price embedded barcode rules for Commande rapide scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Affichage client",
          "steps": [
            "Open Affichage client (see Affichage client chapter for full pairing steps).",
            "Activez and copy the URL d’appairage for the second screen."
          ],
          "caption": "Affichage client Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Confirmez POS mode and scale barcode for retail terminals.",
            "Document which devices use Commande rapide vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Terminez the normal cash and payment sections.",
            "Examinez any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Ouvrez Pointage for the user/session.",
            "Ajoutez a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Ouvrez Comptabilité → Customer statement.",
            "Sélectionnez account code / customer and date range.",
            "Examinez lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a fournisseur account.",
          "steps": [
            "Ouvrez Comptabilité → Supplier statement.",
            "Sélectionnez fournisseur account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and fournisseurs",
          "intro": "Item forms depend on Unités and Fournisseurs master data. Créez those first (Inventory → Unités / Fournisseurs).",
          "steps": [
            "Ensure units and fournisseurs exist (see Unités and fournisseurs chapter).",
            "On the item form, pick stock unit and default fournisseur when purchasing.",
            "Save — purchases and recettes resolve against these references."
          ],
          "caption": "Item form referencing units/fournisseurs.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Unités master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Fournisseurs master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Ouvrez Intégrations → Providers and enable FBR.",
            "Configurez credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Activez PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Activez KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Activez QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Examinez internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Ouvrez Rapports from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Ouvrez Rapports with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Points type de paiement",
          "steps": [
            "Ouvrez Manage → Type de paiements → Add.",
            "Set kind to Points and configure conversion / naming.",
            "Save — Points appears on Payment and Commande rapide."
          ],
          "caption": "Type de paiement form with Points kind.",
          "fields": [
            {
              "name": "Kind: Points",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Distant gateway credentials",
          "intro": "Distant kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Ajoutez or edit a type de paiement with kind Distant.",
            "Choisissez gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Distant type de paiement credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Distant adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the type de paiement."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Disponibilité, QR Ordering, Alertes de sécurité, and Publication du catalogue (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Disponibilité, QR Ordering, Alertes de sécurité.",
            "Open Publication du catalogue only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "nl": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Snelle bestelling",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Meld u aan with a user that can access Snelle bestelling.",
            "Tik op Snelle bestelling in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Snelle bestelling screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Controleer scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a betaaltype without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Kies a betaaltype and amount in the quick checkout panel.",
            "Tik op Voltooi to settle, or open full Payment when you need tax/korting/tip editors."
          ],
          "caption": "Snelle bestelling cart and checkout panel.",
          "fields": [
            {
              "name": "Betaaltype",
              "effect": "Tender method for this sale (Cash, Card, Punten, Remote when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Snelle bestelling",
      "intro": "Snelle bestelling (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Schakel in the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Open Instellingen and find the Klantendisplay card.",
            "Schakel in the display and optionally configure idle media / ads.",
            "Copy the koppelings-URL (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Snelle bestelling when available."
          ],
          "caption": "Klantendisplay Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the koppelings-URL on the second monitor or tablet.",
            "Voeg toe items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Klantendisplay",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Configureer ads and pairing in Settings, then open /customer-display with the koppelings-URL."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Meld u aan on a screen where the assistant widget is allowed.",
            "Tik op the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "AI-assistent",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Open Instellingen → License.",
            "Controleer status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Licentie",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Open Manage → QR Ordering.",
            "Schakel in self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "QR / self-ordering",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Beschikbaarheid panel",
          "steps": [
            "Open Manage → Beschikbaarheid.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Snelle bestelling hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Beschikbaarheid maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Artikelbeschikbaarheid",
      "intro": "Manage → Beschikbaarheid controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Beveiligingswaarschuwingen panel",
          "steps": [
            "Open Manage → Beveiligingswaarschuwingen.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Beveiligingswaarschuwingen list.",
          "fields": []
        }
      },
      "title": "Beveiligingswaarschuwingen",
      "intro": "Manage → Beveiligingswaarschuwingen lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Open Manage → Catalogus publiceren when the tab is visible.",
            "Controleer pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Catalogus publiceren panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Catalogus publiceren",
      "intro": "Manage → Catalogus publiceren (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Eenheden",
          "steps": [
            "Open Voorraad → Eenheden.",
            "Voeg toe units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, recepts, and purchase lines."
          ],
          "caption": "Eenheden master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Tik op Voeg toe on the Eenheden tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Leveranciers",
          "steps": [
            "Open Voorraad → Leveranciers.",
            "Voeg toe vendor name and contact details.",
            "Link leveranciers on purchase orders and items."
          ],
          "caption": "Leveranciers master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Tik op Voeg toe on the Leveranciers tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit leverancier modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required leverancier name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Eenheden en leveranciers",
      "intro": "Inventory master data: units of measure and leveranciers used on items, purchases, and productie. Maak these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Stap 1 — Voeg toe a printer in Manage",
          "steps": [
            "Open Manage → Printers.",
            "Voeg toe a printer with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Printers — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored printer record reused by keukens and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Stap 2 — Print settings (document types)",
          "steps": [
            "Open Manage → Print settings.",
            "Configureer Temp, Final, Keuken, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Stap 3 — Attach printer to a keuken",
          "steps": [
            "Open Manage → Keukens and edit (or create) a keuken.",
            "Assign the printer for keuken tickets.",
            "Bevestig categories/dishes route to this keuken."
          ],
          "caption": "Keuken form with printer attached.",
          "fields": [
            {
              "name": "Printer",
              "effect": "Keuken KOT device; uses the Manage printer record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Stap 4 — Assign print types in Settings",
          "steps": [
            "Open Instellingen → Default printers.",
            "Optionally enable system printers for this browser.",
            "Assign printers for temp, final, refund, delivery, and summary for this terminal/user.",
            "Opslaan."
          ],
          "caption": "Settings → printers assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical printer handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Stap 5 — Verify with KOT or bill",
          "steps": [
            "Open Menu, add a dish that routes to the keuken, tap To keuken — confirm KOT prints.",
            "Or open Payment and print temp / complete for eindbon.",
            "If nothing prints, re-check keuken printer, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to keuken or print bill.",
          "fields": []
        }
      },
      "title": "How-to: Printers end-to-end",
      "intro": "Maak printers in Manage, define print layouts, attach printers to keukens, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Printers and print settings, Keukens, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Stap 1 — Maak keuken and workflow",
          "steps": [
            "Manage → Keukens → Voeg toe keuken (name, printer).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the workflow to the keuken."
          ],
          "caption": "Keuken and workflow setup.",
          "fields": []
        },
        "step-route": {
          "title": "Stap 2 — Route categories or dishes",
          "steps": [
            "On the keuken (or dish/category), assign which items print/route here.",
            "Cache herladen on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the keuken.",
          "fields": []
        },
        "step-board": {
          "title": "Stap 3 — Voltooi a ticket on the board",
          "steps": [
            "From Menu, send an item To keuken.",
            "Open Keuken in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Keuken board with a live ticket.",
          "fields": []
        }
      },
      "title": "How-to: Keukenstations",
      "intro": "Maak a keuken, define workflow stages, assign menu routing and printers, then run a ticket on the Keuken board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Stap 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Cache herladen."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Stap 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Stap 3 — Order and pay",
          "steps": [
            "Tik op a table, enter covers if prompted, add dishes.",
            "To keuken and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "How-to: Verdiepingen en dine-in",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Stap 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Schakel in modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Stap 2 — User, PIN, shift",
          "steps": [
            "Users tab → Voeg toe user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Stap 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Bevestig sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "How-to: Gebruikers en rollen",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Stap 1 — Betaaltype + gateway",
          "steps": [
            "Manage → Betaaltypes → Voeg toe kind Remote.",
            "Kies gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/kortings if the type requires them."
          ],
          "caption": "Remote betaaltype in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Stap 2 — Take payment on a check",
          "steps": [
            "Open Betaling on an order.",
            "Selecteer the Remote type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Remote tender on the payment screen.",
          "fields": []
        }
      },
      "title": "How-to: Remote betalingen",
      "intro": "Configureer a Remote betaaltype with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Stap 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Maak a korting category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Stap 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Voeg toe code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Voltooi payment; check korting reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "How-to: Kortingen en coupons",
      "intro": "Maak korting rules and permissions, add a coupon, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Stap 1 — Configureer QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Stap 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "How-to: QR-bestellen",
      "intro": "Configureer QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Stap 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Stap 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Open Afsluiting — count cash, expenses, payments.",
            "Save draft or Voltooi when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "How-to: Afsluitcyclus",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Stap 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Stap 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "How-to: Fooien en verdeling",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Stap 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Stap 2 — Delivery order and print",
          "steps": [
            "Maak a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "How-to: Bezorging",
      "intro": "Configureer delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Stap 1 — Schakel in and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Stap 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "How-to: Fiscale integraties",
      "intro": "Schakel in FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Stap 1 — Master data and recept",
          "steps": [
            "Inventory → Eenheden / Leveranciers / Items.",
            "Recipes → create recept linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Stap 2 — Production and afstemming",
          "steps": [
            "Production → run a batch; review history.",
            "Keuken afstemming → generate, count, verify."
          ],
          "caption": "Production run and afstemming.",
          "fields": []
        }
      },
      "title": "How-to: Recept naar productie",
      "intro": "Eenheden/leveranciers/items → recept → productie run → keuken afstemming."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Stap 1 — Organization and medewerker",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Voeg toe with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Stap 2 — Attendance to payroll run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "How-to: Van aanname tot payroll",
      "intro": "Cost center → medewerker → pay profile/rules → aanwezigheid → payroll period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Stap 1 — Settings and ads",
          "steps": [
            "Settings → Klantendisplay → enable, configure idle ads.",
            "Copy koppelings-URL."
          ],
          "caption": "Klantendisplay settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Stap 2 — Pair and show cart",
          "steps": [
            "Open koppelings-URL on the second browser/monitor.",
            "Voeg toe items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "How-to: Klantendisplay",
      "intro": "Schakel in customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Vasthouden and fire",
          "intro": "Vasthouden keeps selected new lines from keuken until you fire them. Versturen sends held lines to keuken workflows/print.",
          "steps": [
            "Selecteer one or more new cart lines.",
            "Tik op Vasthouden to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Versturen to send to keuken."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Vasthouden",
              "effect": "Marks selected new lines as held; skips keuken send until fire."
            },
            {
              "name": "Versturen",
              "effect": "Sends held lines to keuken stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Selecteer lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to keuken (KOT)",
          "intro": "To keuken saves the order and routes new (non-held) lines to keuken printers and boards.",
          "steps": [
            "Bevestig lines and seats.",
            "Tik op To keuken.",
            "New lines print/route per keuken assignment; you return to the floor when tables are used."
          ],
          "caption": "To keuken action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Punten tender",
          "intro": "When a Punten betaaltype exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Open Betaling and select the Punten betaaltype.",
            "Enter or confirm the points amount / value to redeem.",
            "Voltooi remaining balance with another tender if needed."
          ],
          "caption": "Punten betaaltype on the tender panel.",
          "fields": [
            {
              "name": "Punten type",
              "effect": "Betaaltype with kind Punten; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Remote / Nano payments",
          "intro": "Remote betaaltypes open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Selecteer a Remote betaaltype configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Remote payment / Nano QR flow.",
          "fields": [
            {
              "name": "Remote type",
              "effect": "Betaaltype kind Remote with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip eindbon",
          "intro": "Print options can skip the eindbon print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Configureer Settings → Print options (skip eindbon) if available.",
            "Voltooi payment as usual.",
            "Final receipt does not print when the option is enabled; temp/keuken prints still follow their rules."
          ],
          "caption": "Voltooi payment with print-options affecting eindbon.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Open Instellingen → Backup / restore.",
            "Maak a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Cache herladen after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Kies restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Configureer PLU length, weight/price embedded barcode rules for Snelle bestelling scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Klantendisplay",
          "steps": [
            "Open Klantendisplay (see Klantendisplay chapter for full pairing steps).",
            "Schakel in and copy the koppelings-URL for the second screen."
          ],
          "caption": "Klantendisplay Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Bevestig POS mode and scale barcode for retail terminals.",
            "Document which devices use Snelle bestelling vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Voltooi the normal cash and payment sections.",
            "Controleer any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Open Klok for the user/session.",
            "Voeg toe a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Open Boekhouding → Customer statement.",
            "Selecteer account code / customer and date range.",
            "Controleer lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a leverancier account.",
          "steps": [
            "Open Boekhouding → Supplier statement.",
            "Selecteer leverancier account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and leveranciers",
          "intro": "Item forms depend on Eenheden and Leveranciers master data. Maak those first (Inventory → Eenheden / Leveranciers).",
          "steps": [
            "Ensure units and leveranciers exist (see Eenheden and leveranciers chapter).",
            "On the item form, pick stock unit and default leverancier when purchasing.",
            "Save — purchases and recepts resolve against these references."
          ],
          "caption": "Item form referencing units/leveranciers.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Eenheden master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Leveranciers master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Open Integraties → Providers and enable FBR.",
            "Configureer credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Schakel in PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Schakel in KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Schakel in QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Controleer internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Open Rapporten from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Open Rapporten with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Punten betaaltype",
          "steps": [
            "Open Manage → Betaaltypes → Add.",
            "Set kind to Punten and configure conversion / naming.",
            "Save — Punten appears on Payment and Snelle bestelling."
          ],
          "caption": "Betaaltype form with Punten kind.",
          "fields": [
            {
              "name": "Kind: Punten",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Remote gateway credentials",
          "intro": "Remote kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Voeg toe or edit a betaaltype with kind Remote.",
            "Kies gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Remote betaaltype credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Remote adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the betaaltype."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Beschikbaarheid, QR Ordering, Beveiligingswaarschuwingen, and Catalogus publiceren (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Beschikbaarheid, QR Ordering, Beveiligingswaarschuwingen.",
            "Open Catalogus publiceren only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "de": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Schnellbestellung",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Melden Sie sich an with a user that can access Schnellbestellung.",
            "Tippen Sie auf Schnellbestellung in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Schnellbestellung screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Prüfen Sie scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a Zahlungsart without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Wählen Sie a Zahlungsart and amount in the quick checkout panel.",
            "Tippen Sie auf Schließen Sie ab to settle, or open full Payment when you need tax/Rabatt/tip editors."
          ],
          "caption": "Schnellbestellung cart and checkout panel.",
          "fields": [
            {
              "name": "Zahlungsart",
              "effect": "Tender method for this sale (Cash, Card, Punkte, Remote when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Schnellbestellung",
      "intro": "Schnellbestellung (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Aktivieren Sie the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Öffnen Sie Einstellungen and find the Kundendisplay card.",
            "Aktivieren Sie the display and optionally configure idle media / ads.",
            "Copy the Kopplungs-URL (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Schnellbestellung when available."
          ],
          "caption": "Kundendisplay Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the Kopplungs-URL on the second monitor or tablet.",
            "Fügen Sie hinzu items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Kundendisplay",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Konfigurieren Sie ads and pairing in Settings, then open /customer-display with the Kopplungs-URL."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Melden Sie sich an on a screen where the assistant widget is allowed.",
            "Tippen Sie auf the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "KI-Assistent",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Öffnen Sie Einstellungen → License.",
            "Prüfen Sie status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Lizenz",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Öffnen Sie Manage → QR Ordering.",
            "Aktivieren Sie self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "QR- / Self-Ordering",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Verfügbarkeit panel",
          "steps": [
            "Öffnen Sie Manage → Verfügbarkeit.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Schnellbestellung hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Verfügbarkeit maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Artikelverfügbarkeit",
      "intro": "Manage → Verfügbarkeit controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Sicherheitswarnungen panel",
          "steps": [
            "Öffnen Sie Manage → Sicherheitswarnungen.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Sicherheitswarnungen list.",
          "fields": []
        }
      },
      "title": "Sicherheitswarnungen",
      "intro": "Manage → Sicherheitswarnungen lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Öffnen Sie Manage → Katalog veröffentlichen when the tab is visible.",
            "Prüfen Sie pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Katalog veröffentlichen panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Katalog veröffentlichen",
      "intro": "Manage → Katalog veröffentlichen (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Einheiten",
          "steps": [
            "Öffnen Sie Lager → Einheiten.",
            "Fügen Sie hinzu units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, Rezepts, and purchase lines."
          ],
          "caption": "Einheiten master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Tippen Sie auf Fügen Sie hinzu on the Einheiten tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Lieferanten",
          "steps": [
            "Öffnen Sie Lager → Lieferanten.",
            "Fügen Sie hinzu vendor name and contact details.",
            "Link Lieferants on purchase orders and items."
          ],
          "caption": "Lieferanten master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Tippen Sie auf Fügen Sie hinzu on the Lieferanten tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit Lieferant modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required Lieferant name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Einheiten und Lieferanten",
      "intro": "Inventory master data: units of measure and Lieferants used on items, purchases, and Produktion. Erstellen Sie these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Schritt 1 — Fügen Sie hinzu a Drucker in Manage",
          "steps": [
            "Öffnen Sie Manage → Druckers.",
            "Fügen Sie hinzu a Drucker with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Druckers — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored Drucker record reused by Küches and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Schritt 2 — Print settings (document types)",
          "steps": [
            "Öffnen Sie Manage → Print settings.",
            "Konfigurieren Sie Temp, Final, Küche, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Schritt 3 — Attach Drucker to a Küche",
          "steps": [
            "Öffnen Sie Manage → Küches and edit (or create) a Küche.",
            "Assign the Drucker for Küche tickets.",
            "Bestätigen Sie categories/dishes route to this Küche."
          ],
          "caption": "Küche form with Drucker attached.",
          "fields": [
            {
              "name": "Drucker",
              "effect": "Küche KOT device; uses the Manage Drucker record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Schritt 4 — Assign print types in Settings",
          "steps": [
            "Öffnen Sie Einstellungen → Default Druckers.",
            "Optionally enable system Druckers for this browser.",
            "Assign Druckers for temp, final, refund, delivery, and summary for this terminal/user.",
            "Speichern."
          ],
          "caption": "Settings → Druckers assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical Drucker handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Schritt 5 — Verify with KOT or bill",
          "steps": [
            "Öffnen Sie Menü, add a dish that routes to the Küche, tap To Küche — confirm KOT prints.",
            "Or open Payment and print temp / complete for Endbeleg.",
            "If nothing prints, re-check Küche Drucker, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to Küche or print bill.",
          "fields": []
        }
      },
      "title": "How-to: Drucker end-to-end",
      "intro": "Erstellen Sie Druckers in Manage, define print layouts, attach Druckers to Küches, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Druckers and print settings, Küches, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Schritt 1 — Erstellen Sie Küche and Workflow",
          "steps": [
            "Manage → Küches → Fügen Sie hinzu Küche (name, Drucker).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the Workflow to the Küche."
          ],
          "caption": "Küche and Workflow setup.",
          "fields": []
        },
        "step-route": {
          "title": "Schritt 2 — Route categories or dishes",
          "steps": [
            "On the Küche (or dish/category), assign which items print/route here.",
            "Cache neu laden on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the Küche.",
          "fields": []
        },
        "step-board": {
          "title": "Schritt 3 — Schließen Sie ab a ticket on the board",
          "steps": [
            "From Menu, send an item To Küche.",
            "Open Küche in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Küche board with a live ticket.",
          "fields": []
        }
      },
      "title": "How-to: Küchenstationen",
      "intro": "Erstellen Sie a Küche, define Workflow stages, assign menu routing and Druckers, then run a ticket on the Küche board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Schritt 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Cache neu laden."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Schritt 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Schritt 3 — Order and pay",
          "steps": [
            "Tippen Sie auf a table, enter covers if prompted, add dishes.",
            "To Küche and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "How-to: Etagen und Tischservice",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Schritt 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Aktivieren Sie modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Schritt 2 — User, PIN, shift",
          "steps": [
            "Users tab → Fügen Sie hinzu user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Schritt 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Bestätigen Sie sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "How-to: Benutzer und Rollen",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Schritt 1 — Zahlungsart + gateway",
          "steps": [
            "Manage → Zahlungsarts → Fügen Sie hinzu kind Remote.",
            "Wählen Sie gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/Rabatts if the type requires them."
          ],
          "caption": "Remote Zahlungsart in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Schritt 2 — Take payment on a check",
          "steps": [
            "Öffnen Sie Zahlung on an order.",
            "Wählen Sie the Remote type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Remote tender on the payment screen.",
          "fields": []
        }
      },
      "title": "How-to: Remote-Zahlungen",
      "intro": "Konfigurieren Sie a Remote Zahlungsart with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Schritt 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Erstellen Sie a Rabatt category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Schritt 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Fügen Sie hinzu code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Schließen Sie ab payment; check Rabatt reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "How-to: Rabatte und Coupons",
      "intro": "Erstellen Sie Rabatt rules and permissions, add a Coupon, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Schritt 1 — Konfigurieren Sie QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Schritt 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "How-to: QR-Bestellung",
      "intro": "Konfigurieren Sie QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Schritt 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Schritt 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Öffnen Sie Abschluss — count cash, expenses, payments.",
            "Save draft or Schließen Sie ab when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "How-to: Abschlusszyklus",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Schritt 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Schritt 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "How-to: Trinkgeld und Verteilung",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Schritt 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Schritt 2 — Delivery order and print",
          "steps": [
            "Erstellen Sie a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "How-to: Lieferung",
      "intro": "Konfigurieren Sie delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Schritt 1 — Aktivieren Sie and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Schritt 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "How-to: Fiskale Integrationen",
      "intro": "Aktivieren Sie FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Schritt 1 — Master data and Rezept",
          "steps": [
            "Inventory → Einheiten / Lieferanten / Items.",
            "Recipes → create Rezept linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Schritt 2 — Production and Abstimmung",
          "steps": [
            "Production → run a batch; review history.",
            "Küche Abstimmung → generate, count, verify."
          ],
          "caption": "Production run and Abstimmung.",
          "fields": []
        }
      },
      "title": "How-to: Rezept zu Produktion",
      "intro": "Einheiten/Lieferants/items → Rezept → Produktion run → Küche Abstimmung."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Schritt 1 — Organization and Mitarbeiter",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Fügen Sie hinzu with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Schritt 2 — Attendance to Gehaltsabrechnung run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "How-to: Von Einstellung bis Gehaltsabrechnung",
      "intro": "Cost center → Mitarbeiter → pay profile/rules → Anwesenheit → Gehaltsabrechnung period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Schritt 1 — Settings and ads",
          "steps": [
            "Settings → Kundendisplay → enable, configure idle ads.",
            "Copy Kopplungs-URL."
          ],
          "caption": "Kundendisplay settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Schritt 2 — Pair and show cart",
          "steps": [
            "Open Kopplungs-URL on the second browser/monitor.",
            "Fügen Sie hinzu items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "How-to: Kundendisplay",
      "intro": "Aktivieren Sie customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Halten and fire",
          "intro": "Halten keeps selected new lines from Küche until you fire them. Senden sends held lines to Küche Workflows/print.",
          "steps": [
            "Wählen Sie one or more new cart lines.",
            "Tippen Sie auf Halten to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Senden to send to Küche."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Halten",
              "effect": "Marks selected new lines as held; skips Küche send until fire."
            },
            {
              "name": "Senden",
              "effect": "Sends held lines to Küche stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Wählen Sie lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to Küche (KOT)",
          "intro": "To Küche saves the order and routes new (non-held) lines to Küche Druckers and boards.",
          "steps": [
            "Bestätigen Sie lines and seats.",
            "Tippen Sie auf To Küche.",
            "New lines print/route per Küche assignment; you return to the floor when tables are used."
          ],
          "caption": "To Küche action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Punkte tender",
          "intro": "When a Punkte Zahlungsart exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Öffnen Sie Zahlung and select the Punkte Zahlungsart.",
            "Enter or confirm the points amount / value to redeem.",
            "Schließen Sie ab remaining balance with another tender if needed."
          ],
          "caption": "Punkte Zahlungsart on the tender panel.",
          "fields": [
            {
              "name": "Punkte type",
              "effect": "Zahlungsart with kind Punkte; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Remote / Nano payments",
          "intro": "Remote Zahlungsarts open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Wählen Sie a Remote Zahlungsart configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Remote payment / Nano QR flow.",
          "fields": [
            {
              "name": "Remote type",
              "effect": "Zahlungsart kind Remote with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip Endbeleg",
          "intro": "Print options can skip the Endbeleg print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Konfigurieren Sie Settings → Print options (skip Endbeleg) if available.",
            "Schließen Sie ab payment as usual.",
            "Final receipt does not print when the option is enabled; temp/Küche prints still follow their rules."
          ],
          "caption": "Schließen Sie ab payment with print-options affecting Endbeleg.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Öffnen Sie Einstellungen → Backup / restore.",
            "Erstellen Sie a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Cache neu laden after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Wählen Sie restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Konfigurieren Sie PLU length, weight/price embedded barcode rules for Schnellbestellung scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Kundendisplay",
          "steps": [
            "Open Kundendisplay (see Kundendisplay chapter for full pairing steps).",
            "Aktivieren Sie and copy the Kopplungs-URL for the second screen."
          ],
          "caption": "Kundendisplay Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Bestätigen Sie POS mode and scale barcode for retail terminals.",
            "Document which devices use Schnellbestellung vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Schließen Sie ab the normal cash and payment sections.",
            "Prüfen Sie any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Öffnen Sie Stempeluhr for the user/session.",
            "Fügen Sie hinzu a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Öffnen Sie Buchhaltung → Customer statement.",
            "Wählen Sie account code / customer and date range.",
            "Prüfen Sie lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a Lieferant account.",
          "steps": [
            "Öffnen Sie Buchhaltung → Supplier statement.",
            "Wählen Sie Lieferant account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and Lieferants",
          "intro": "Item forms depend on Einheiten and Lieferanten master data. Erstellen Sie those first (Inventory → Einheiten / Lieferanten).",
          "steps": [
            "Ensure units and Lieferants exist (see Einheiten and Lieferants chapter).",
            "On the item form, pick stock unit and default Lieferant when purchasing.",
            "Save — purchases and Rezepts resolve against these references."
          ],
          "caption": "Item form referencing units/Lieferants.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Einheiten master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Lieferanten master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Öffnen Sie Integrationen → Providers and enable FBR.",
            "Konfigurieren Sie credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Aktivieren Sie PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Aktivieren Sie KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Aktivieren Sie QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Prüfen Sie internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Öffnen Sie Berichte from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Öffnen Sie Berichte with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Punkte Zahlungsart",
          "steps": [
            "Öffnen Sie Manage → Zahlungsarts → Add.",
            "Set kind to Punkte and configure conversion / naming.",
            "Save — Punkte appears on Payment and Schnellbestellung."
          ],
          "caption": "Zahlungsart form with Punkte kind.",
          "fields": [
            {
              "name": "Kind: Punkte",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Remote gateway credentials",
          "intro": "Remote kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Fügen Sie hinzu or edit a Zahlungsart with kind Remote.",
            "Wählen Sie gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Remote Zahlungsart credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Remote adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the Zahlungsart."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Verfügbarkeit, QR Ordering, Sicherheitswarnungen, and Katalog veröffentlichen (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Verfügbarkeit, QR Ordering, Sicherheitswarnungen.",
            "Open Katalog veröffentlichen only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "it": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Ordine rapido",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Accedi with a user that can access Ordine rapido.",
            "Tocca Ordine rapido in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Ordine rapido screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Rivedi scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a tipo di pagamento without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Scegli a tipo di pagamento and amount in the quick checkout panel.",
            "Tocca Completa to settle, or open full Payment when you need tax/sconto/tip editors."
          ],
          "caption": "Ordine rapido cart and checkout panel.",
          "fields": [
            {
              "name": "Tipo di pagamento",
              "effect": "Tender method for this sale (Cash, Card, Punti, Remoto when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Ordine rapido",
      "intro": "Ordine rapido (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Abilita the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Apri Impostazioni and find the Display cliente card.",
            "Abilita the display and optionally configure idle media / ads.",
            "Copy the URL di abbinamento (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Ordine rapido when available."
          ],
          "caption": "Display cliente Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the URL di abbinamento on the second monitor or tablet.",
            "Aggiungi items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Display cliente",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Configura ads and pairing in Settings, then open /customer-display with the URL di abbinamento."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Accedi on a screen where the assistant widget is allowed.",
            "Tocca the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "Assistente IA",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Apri Impostazioni → License.",
            "Rivedi status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Licenza",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Apri Manage → QR Ordering.",
            "Abilita self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "Ordini QR / self-order",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Disponibilità panel",
          "steps": [
            "Apri Manage → Disponibilità.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Ordine rapido hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Disponibilità maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Disponibilità articoli",
      "intro": "Manage → Disponibilità controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Avvisi di sicurezza panel",
          "steps": [
            "Apri Manage → Avvisi di sicurezza.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Avvisi di sicurezza list.",
          "fields": []
        }
      },
      "title": "Avvisi di sicurezza",
      "intro": "Manage → Avvisi di sicurezza lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Apri Manage → Pubblicazione catalogo when the tab is visible.",
            "Rivedi pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Pubblicazione catalogo panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Pubblicazione catalogo",
      "intro": "Manage → Pubblicazione catalogo (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Unità",
          "steps": [
            "Apri Magazzino → Unità.",
            "Aggiungi units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, ricettas, and purchase lines."
          ],
          "caption": "Unità master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Tocca Aggiungi on the Unità tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Fornitori",
          "steps": [
            "Apri Magazzino → Fornitori.",
            "Aggiungi vendor name and contact details.",
            "Link fornitores on purchase orders and items."
          ],
          "caption": "Fornitori master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Tocca Aggiungi on the Fornitori tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit fornitore modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required fornitore name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Unità e fornitori",
      "intro": "Inventory master data: units of measure and fornitores used on items, purchases, and produzione. Crea these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Passo 1 — Aggiungi a stampante in Manage",
          "steps": [
            "Apri Manage → Stampantes.",
            "Aggiungi a stampante with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Stampantes — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored stampante record reused by cucinas and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Passo 2 — Print settings (document types)",
          "steps": [
            "Apri Manage → Print settings.",
            "Configura Temp, Final, Cucina, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Passo 3 — Attach stampante to a cucina",
          "steps": [
            "Apri Manage → Cucinas and edit (or create) a cucina.",
            "Assign the stampante for cucina tickets.",
            "Conferma categories/dishes route to this cucina."
          ],
          "caption": "Cucina form with stampante attached.",
          "fields": [
            {
              "name": "Stampante",
              "effect": "Cucina KOT device; uses the Manage stampante record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Passo 4 — Assign print types in Settings",
          "steps": [
            "Apri Impostazioni → Default stampantes.",
            "Optionally enable system stampantes for this browser.",
            "Assign stampantes for temp, final, refund, delivery, and summary for this terminal/user.",
            "Salva."
          ],
          "caption": "Settings → stampantes assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical stampante handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Passo 5 — Verify with KOT or bill",
          "steps": [
            "Apri Menu, add a dish that routes to the cucina, tap To cucina — confirm KOT prints.",
            "Or open Payment and print temp / complete for scontrino finale.",
            "If nothing prints, re-check cucina stampante, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to cucina or print bill.",
          "fields": []
        }
      },
      "title": "Come fare: Stampanti end-to-end",
      "intro": "Crea stampantes in Manage, define print layouts, attach stampantes to cucinas, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Stampantes and print settings, Cucinas, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Passo 1 — Crea cucina and flusso di lavoro",
          "steps": [
            "Manage → Cucinas → Aggiungi cucina (name, stampante).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the flusso di lavoro to the cucina."
          ],
          "caption": "Cucina and flusso di lavoro setup.",
          "fields": []
        },
        "step-route": {
          "title": "Passo 2 — Route categories or dishes",
          "steps": [
            "On the cucina (or dish/category), assign which items print/route here.",
            "Ricarica cache on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the cucina.",
          "fields": []
        },
        "step-board": {
          "title": "Passo 3 — Completa a ticket on the board",
          "steps": [
            "From Menu, send an item To cucina.",
            "Open Cucina in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Cucina board with a live ticket.",
          "fields": []
        }
      },
      "title": "Come fare: Stazioni cucina",
      "intro": "Crea a cucina, define flusso di lavoro stages, assign menu routing and stampantes, then run a ticket on the Cucina board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Passo 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Ricarica cache."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Passo 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Passo 3 — Order and pay",
          "steps": [
            "Tocca a table, enter covers if prompted, add dishes.",
            "To cucina and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "Come fare: Piani e servizio al tavolo",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Passo 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Abilita modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Passo 2 — User, PIN, shift",
          "steps": [
            "Users tab → Aggiungi user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Passo 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Conferma sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "Come fare: Utenti e ruoli",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Passo 1 — Tipo di pagamento + gateway",
          "steps": [
            "Manage → Tipo di pagamentos → Aggiungi kind Remoto.",
            "Scegli gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/scontos if the type requires them."
          ],
          "caption": "Remoto tipo di pagamento in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Passo 2 — Take payment on a check",
          "steps": [
            "Apri Pagamento on an order.",
            "Seleziona the Remoto type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Remoto tender on the payment screen.",
          "fields": []
        }
      },
      "title": "Come fare: Pagamenti remoti",
      "intro": "Configura a Remoto tipo di pagamento with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Passo 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Crea a sconto category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Passo 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Aggiungi code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Completa payment; check sconto reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "Come fare: Sconti e coupon",
      "intro": "Crea sconto rules and permissions, add a coupon, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Passo 1 — Configura QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Passo 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "Come fare: Ordini QR",
      "intro": "Configura QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Passo 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Passo 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Apri Chiusura — count cash, expenses, payments.",
            "Save draft or Completa when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "Come fare: Ciclo di chiusura",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Passo 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Passo 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "Come fare: Mance e distribuzione",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Passo 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Passo 2 — Delivery order and print",
          "steps": [
            "Crea a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "Come fare: Delivery",
      "intro": "Configura delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Passo 1 — Abilita and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Passo 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "Come fare: Integrazioni fiscali",
      "intro": "Abilita FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Passo 1 — Master data and ricetta",
          "steps": [
            "Inventory → Unità / Fornitori / Items.",
            "Recipes → create ricetta linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Passo 2 — Production and riconciliazione",
          "steps": [
            "Production → run a batch; review history.",
            "Cucina riconciliazione → generate, count, verify."
          ],
          "caption": "Production run and riconciliazione.",
          "fields": []
        }
      },
      "title": "Come fare: Dalla ricetta alla produzione",
      "intro": "Unità/fornitores/items → ricetta → produzione run → cucina riconciliazione."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Passo 1 — Organization and dipendente",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Aggiungi with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Passo 2 — Attendance to payroll run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "Come fare: Dall’assunzione al payroll",
      "intro": "Cost center → dipendente → pay profile/rules → presenze → payroll period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Passo 1 — Settings and ads",
          "steps": [
            "Settings → Display cliente → enable, configure idle ads.",
            "Copy URL di abbinamento."
          ],
          "caption": "Display cliente settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Passo 2 — Pair and show cart",
          "steps": [
            "Open URL di abbinamento on the second browser/monitor.",
            "Aggiungi items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "Come fare: Display cliente",
      "intro": "Abilita customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Trattieni and fire",
          "intro": "Trattieni keeps selected new lines from cucina until you fire them. Invia sends held lines to cucina flusso di lavoros/print.",
          "steps": [
            "Seleziona one or more new cart lines.",
            "Tocca Trattieni to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Invia to send to cucina."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Trattieni",
              "effect": "Marks selected new lines as held; skips cucina send until fire."
            },
            {
              "name": "Invia",
              "effect": "Sends held lines to cucina stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Seleziona lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to cucina (KOT)",
          "intro": "To cucina saves the order and routes new (non-held) lines to cucina stampantes and boards.",
          "steps": [
            "Conferma lines and seats.",
            "Tocca To cucina.",
            "New lines print/route per cucina assignment; you return to the floor when tables are used."
          ],
          "caption": "To cucina action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Punti tender",
          "intro": "When a Punti tipo di pagamento exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Apri Pagamento and select the Punti tipo di pagamento.",
            "Enter or confirm the points amount / value to redeem.",
            "Completa remaining balance with another tender if needed."
          ],
          "caption": "Punti tipo di pagamento on the tender panel.",
          "fields": [
            {
              "name": "Punti type",
              "effect": "Tipo di pagamento with kind Punti; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Remoto / Nano payments",
          "intro": "Remoto tipo di pagamentos open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Seleziona a Remoto tipo di pagamento configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Remoto payment / Nano QR flow.",
          "fields": [
            {
              "name": "Remoto type",
              "effect": "Tipo di pagamento kind Remoto with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip scontrino finale",
          "intro": "Print options can skip the scontrino finale print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Configura Settings → Print options (skip scontrino finale) if available.",
            "Completa payment as usual.",
            "Final receipt does not print when the option is enabled; temp/cucina prints still follow their rules."
          ],
          "caption": "Completa payment with print-options affecting scontrino finale.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Apri Impostazioni → Backup / restore.",
            "Crea a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Ricarica cache after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Scegli restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Configura PLU length, weight/price embedded barcode rules for Ordine rapido scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Display cliente",
          "steps": [
            "Open Display cliente (see Display cliente chapter for full pairing steps).",
            "Abilita and copy the URL di abbinamento for the second screen."
          ],
          "caption": "Display cliente Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Conferma POS mode and scale barcode for retail terminals.",
            "Document which devices use Ordine rapido vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Completa the normal cash and payment sections.",
            "Rivedi any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Apri Timbratura for the user/session.",
            "Aggiungi a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Apri Contabilità → Customer statement.",
            "Seleziona account code / customer and date range.",
            "Rivedi lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a fornitore account.",
          "steps": [
            "Apri Contabilità → Supplier statement.",
            "Seleziona fornitore account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and fornitores",
          "intro": "Item forms depend on Unità and Fornitori master data. Crea those first (Inventory → Unità / Fornitori).",
          "steps": [
            "Ensure units and fornitores exist (see Unità and fornitores chapter).",
            "On the item form, pick stock unit and default fornitore when purchasing.",
            "Save — purchases and ricettas resolve against these references."
          ],
          "caption": "Item form referencing units/fornitores.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Unità master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Fornitori master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Apri Integrazioni → Providers and enable FBR.",
            "Configura credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Abilita PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Abilita KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Abilita QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Rivedi internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Apri Report from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Apri Report with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Punti tipo di pagamento",
          "steps": [
            "Apri Manage → Tipo di pagamentos → Add.",
            "Set kind to Punti and configure conversion / naming.",
            "Save — Punti appears on Payment and Ordine rapido."
          ],
          "caption": "Tipo di pagamento form with Punti kind.",
          "fields": [
            {
              "name": "Kind: Punti",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Remoto gateway credentials",
          "intro": "Remoto kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Aggiungi or edit a tipo di pagamento with kind Remoto.",
            "Scegli gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Remoto tipo di pagamento credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Remoto adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the tipo di pagamento."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Disponibilità, QR Ordering, Avvisi di sicurezza, and Pubblicazione catalogo (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Disponibilità, QR Ordering, Avvisi di sicurezza.",
            "Open Pubblicazione catalogo only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "ar": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open طلب سريع",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "سجّل الدخول with a user that can access طلب سريع.",
            "المس طلب سريع in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "طلب سريع screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "راجع scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a نوع الدفع without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "اختر a نوع الدفع and amount in the quick checkout panel.",
            "المس أكمل to settle, or open full Payment when you need tax/خصم/tip editors."
          ],
          "caption": "طلب سريع cart and checkout panel.",
          "fields": [
            {
              "name": "نوع الدفع",
              "effect": "Tender method for this sale (Cash, Card, نقاط, عن بُعد when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "طلب سريع",
      "intro": "طلب سريع (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "فعّل the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "افتح الإعدادات and find the شاشة العميل card.",
            "فعّل the display and optionally configure idle media / ads.",
            "Copy the رابط الاقتران (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/طلب سريع when available."
          ],
          "caption": "شاشة العميل Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the رابط الاقتران on the second monitor or tablet.",
            "أضف items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "شاشة العميل",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. هيئ ads and pairing in Settings, then open /customer-display with the رابط الاقتران."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "سجّل الدخول on a screen where the assistant widget is allowed.",
            "المس the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "مساعد الذكاء الاصطناعي",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "افتح الإعدادات → License.",
            "راجع status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "الترخيص",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "افتح الإدارة → QR Ordering.",
            "فعّل self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "طلب QR / ذاتي",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "التوفر panel",
          "steps": [
            "افتح الإدارة → التوفر.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and طلب سريع hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "التوفر maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "توفر الأصناف",
      "intro": "Manage → التوفر controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "تنبيهات الأمان panel",
          "steps": [
            "افتح الإدارة → تنبيهات الأمان.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "تنبيهات الأمان list.",
          "fields": []
        }
      },
      "title": "تنبيهات الأمان",
      "intro": "Manage → تنبيهات الأمان lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "افتح الإدارة → نشر الكتالوج when the tab is visible.",
            "راجع pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "نشر الكتالوج panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "نشر الكتالوج",
      "intro": "Manage → نشر الكتالوج (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "وحدات",
          "steps": [
            "افتح المخزون → وحدات.",
            "أضف units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, وصفةs, and purchase lines."
          ],
          "caption": "وحدات master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "المس أضف on the وحدات tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "مورّدون",
          "steps": [
            "افتح المخزون → مورّدون.",
            "أضف vendor name and contact details.",
            "Link مورّدs on purchase orders and items."
          ],
          "caption": "مورّدون master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "المس أضف on the مورّدون tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit مورّد modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required مورّد name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "الوحدات والمورّدون",
      "intro": "Inventory master data: units of measure and مورّدs used on items, purchases, and إنتاج. أنشئ these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "الخطوة 1 — أضف a طابعة in Manage",
          "steps": [
            "افتح الإدارة → طابعةs.",
            "أضف a طابعة with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → طابعةs — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored طابعة record reused by مطبخs and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "الخطوة 2 — Print settings (document types)",
          "steps": [
            "افتح الإدارة → Print settings.",
            "هيئ Temp, Final, مطبخ, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "الخطوة 3 — Attach طابعة to a مطبخ",
          "steps": [
            "افتح الإدارة → مطبخs and edit (or create) a مطبخ.",
            "Assign the طابعة for مطبخ tickets.",
            "أكّد categories/dishes route to this مطبخ."
          ],
          "caption": "مطبخ form with طابعة attached.",
          "fields": [
            {
              "name": "طابعة",
              "effect": "مطبخ KOT device; uses the Manage طابعة record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "الخطوة 4 — Assign print types in Settings",
          "steps": [
            "افتح الإعدادات → Default طابعةs.",
            "Optionally enable system طابعةs for this browser.",
            "Assign طابعةs for temp, final, refund, delivery, and summary for this terminal/user.",
            "احفظ."
          ],
          "caption": "Settings → طابعةs assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical طابعة handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "الخطوة 5 — Verify with KOT or bill",
          "steps": [
            "افتح القائمة, add a dish that routes to the مطبخ, tap To مطبخ — confirm KOT prints.",
            "Or open Payment and print temp / complete for إيصال نهائي.",
            "If nothing prints, re-check مطبخ طابعة, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to مطبخ or print bill.",
          "fields": []
        }
      },
      "title": "كيف: الطابعات من البداية للنهاية",
      "intro": "أنشئ طابعةs in Manage, define print layouts, attach طابعةs to مطبخs, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also طابعةs and print settings, مطبخs, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "الخطوة 1 — أنشئ مطبخ and سير العمل",
          "steps": [
            "Manage → مطبخs → أضف مطبخ (name, طابعة).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the سير العمل to the مطبخ."
          ],
          "caption": "مطبخ and سير العمل setup.",
          "fields": []
        },
        "step-route": {
          "title": "الخطوة 2 — Route categories or dishes",
          "steps": [
            "On the مطبخ (or dish/category), assign which items print/route here.",
            "أعد تحميل الذاكرة المؤقتة on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the مطبخ.",
          "fields": []
        },
        "step-board": {
          "title": "الخطوة 3 — أكمل a ticket on the board",
          "steps": [
            "From Menu, send an item To مطبخ.",
            "Open مطبخ in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "مطبخ board with a live ticket.",
          "fields": []
        }
      },
      "title": "كيف: محطات المطبخ",
      "intro": "أنشئ a مطبخ, define سير العمل stages, assign menu routing and طابعةs, then run a ticket on the مطبخ board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "الخطوة 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "أعد تحميل الذاكرة المؤقتة."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "الخطوة 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "الخطوة 3 — Order and pay",
          "steps": [
            "المس a table, enter covers if prompted, add dishes.",
            "To مطبخ and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "كيف: الطوابق والخدمة على الطاولة",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "الخطوة 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "فعّل modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "الخطوة 2 — User, PIN, shift",
          "steps": [
            "Users tab → أضف user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "الخطوة 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "أكّد sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "كيف: المستخدمون والأدوار",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "الخطوة 1 — نوع الدفع + gateway",
          "steps": [
            "Manage → نوع الدفعs → أضف kind عن بُعد.",
            "اختر gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/خصمs if the type requires them."
          ],
          "caption": "عن بُعد نوع الدفع in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "الخطوة 2 — Take payment on a check",
          "steps": [
            "افتح الدفع on an order.",
            "اختر the عن بُعد type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "عن بُعد tender on the payment screen.",
          "fields": []
        }
      },
      "title": "كيف: المدفوعات عن بُعد",
      "intro": "هيئ a عن بُعد نوع الدفع with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "الخطوة 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "أنشئ a خصم category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "الخطوة 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → أضف code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "أكمل payment; check خصم reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "كيف: الخصومات والقسائم",
      "intro": "أنشئ خصم rules and permissions, add a قسيمة, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "الخطوة 1 — هيئ QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "الخطوة 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "كيف: طلب QR",
      "intro": "هيئ QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "الخطوة 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "الخطوة 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "افتح الإغلاق — count cash, expenses, payments.",
            "Save draft or أكمل when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "كيف: دورة الإغلاق",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "الخطوة 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "الخطوة 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "كيف: البقشيش والتوزيع",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "الخطوة 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "الخطوة 2 — Delivery order and print",
          "steps": [
            "أنشئ a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "كيف: التوصيل",
      "intro": "هيئ delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "الخطوة 1 — فعّل and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "الخطوة 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "كيف: التكاملات الضريبية",
      "intro": "فعّل FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "الخطوة 1 — Master data and وصفة",
          "steps": [
            "Inventory → وحدات / مورّدون / Items.",
            "Recipes → create وصفة linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "الخطوة 2 — Production and مطابقة",
          "steps": [
            "Production → run a batch; review history.",
            "مطبخ مطابقة → generate, count, verify."
          ],
          "caption": "Production run and مطابقة.",
          "fields": []
        }
      },
      "title": "كيف: من الوصفة إلى الإنتاج",
      "intro": "وحدات/مورّدs/items → وصفة → إنتاج run → مطبخ مطابقة."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "الخطوة 1 — Organization and موظف",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → أضف with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "الخطوة 2 — Attendance to الرواتب run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "كيف: من التوظيف إلى الرواتب",
      "intro": "Cost center → موظف → pay profile/rules → الحضور → الرواتب period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "الخطوة 1 — Settings and ads",
          "steps": [
            "Settings → شاشة العميل → enable, configure idle ads.",
            "Copy رابط الاقتران."
          ],
          "caption": "شاشة العميل settings.",
          "fields": []
        },
        "step-pair": {
          "title": "الخطوة 2 — Pair and show cart",
          "steps": [
            "Open رابط الاقتران on the second browser/monitor.",
            "أضف items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "كيف: شاشة العميل",
      "intro": "فعّل customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "تعليق and fire",
          "intro": "تعليق keeps selected new lines from مطبخ until you fire them. إرسال sends held lines to مطبخ سير العملs/print.",
          "steps": [
            "اختر one or more new cart lines.",
            "المس تعليق to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap إرسال to send to مطبخ."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "تعليق",
              "effect": "Marks selected new lines as held; skips مطبخ send until fire."
            },
            {
              "name": "إرسال",
              "effect": "Sends held lines to مطبخ stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "اختر lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to مطبخ (KOT)",
          "intro": "To مطبخ saves the order and routes new (non-held) lines to مطبخ طابعةs and boards.",
          "steps": [
            "أكّد lines and seats.",
            "المس To مطبخ.",
            "New lines print/route per مطبخ assignment; you return to the floor when tables are used."
          ],
          "caption": "To مطبخ action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "نقاط tender",
          "intro": "When a نقاط نوع الدفع exists, redeem loyalty points as tender on the check.",
          "steps": [
            "افتح الدفع and select the نقاط نوع الدفع.",
            "Enter or confirm the points amount / value to redeem.",
            "أكمل remaining balance with another tender if needed."
          ],
          "caption": "نقاط نوع الدفع on the tender panel.",
          "fields": [
            {
              "name": "نقاط type",
              "effect": "نوع الدفع with kind نقاط; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "عن بُعد / Nano payments",
          "intro": "عن بُعد نوع الدفعs open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "اختر a عن بُعد نوع الدفع configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "عن بُعد payment / Nano QR flow.",
          "fields": [
            {
              "name": "عن بُعد type",
              "effect": "نوع الدفع kind عن بُعد with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip إيصال نهائي",
          "intro": "Print options can skip the إيصال نهائي print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "هيئ Settings → Print options (skip إيصال نهائي) if available.",
            "أكمل payment as usual.",
            "Final receipt does not print when the option is enabled; temp/مطبخ prints still follow their rules."
          ],
          "caption": "أكمل payment with print-options affecting إيصال نهائي.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "افتح الإعدادات → Backup / restore.",
            "أنشئ a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "أعد تحميل الذاكرة المؤقتة after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "اختر restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "هيئ PLU length, weight/price embedded barcode rules for طلب سريع scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "شاشة العميل",
          "steps": [
            "Open شاشة العميل (see شاشة العميل chapter for full pairing steps).",
            "فعّل and copy the رابط الاقتران for the second screen."
          ],
          "caption": "شاشة العميل Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "أكّد POS mode and scale barcode for retail terminals.",
            "Document which devices use طلب سريع vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "أكمل the normal cash and payment sections.",
            "راجع any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "افتح الساعة for the user/session.",
            "أضف a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "افتح الحسابات → Customer statement.",
            "اختر account code / customer and date range.",
            "راجع lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a مورّد account.",
          "steps": [
            "افتح الحسابات → Supplier statement.",
            "اختر مورّد account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and مورّدs",
          "intro": "Item forms depend on وحدات and مورّدون master data. أنشئ those first (Inventory → وحدات / مورّدون).",
          "steps": [
            "Ensure units and مورّدs exist (see وحدات and مورّدs chapter).",
            "On the item form, pick stock unit and default مورّد when purchasing.",
            "Save — purchases and وصفةs resolve against these references."
          ],
          "caption": "Item form referencing units/مورّدs.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from وحدات master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from مورّدون master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "افتح التكاملات → Providers and enable FBR.",
            "هيئ credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "فعّل PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "فعّل KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "فعّل QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "راجع internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "افتح التقارير from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "افتح التقارير with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "نقاط نوع الدفع",
          "steps": [
            "افتح الإدارة → نوع الدفعs → Add.",
            "Set kind to نقاط and configure conversion / naming.",
            "Save — نقاط appears on Payment and طلب سريع."
          ],
          "caption": "نوع الدفع form with نقاط kind.",
          "fields": [
            {
              "name": "Kind: نقاط",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "عن بُعد gateway credentials",
          "intro": "عن بُعد kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "أضف or edit a نوع الدفع with kind عن بُعد.",
            "اختر gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "عن بُعد نوع الدفع credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "عن بُعد adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the نوع الدفع."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes التوفر, QR Ordering, تنبيهات الأمان, and نشر الكتالوج (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find التوفر, QR Ordering, تنبيهات الأمان.",
            "Open نشر الكتالوج only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  },
  "ru": {
    "quick-order": {
      "sections": {
        "open": {
          "title": "Open Быстрый заказ",
          "intro": "Open from the sidebar when the quick module is enabled for your build and role.",
          "steps": [
            "Войдите with a user that can access Быстрый заказ.",
            "Нажмите Быстрый заказ in the sidebar (or go to /quick).",
            "The screen shows scan status, browse catalog, cart, and checkout."
          ],
          "caption": "Быстрый заказ screen with scan, browse, and cart.",
          "fields": []
        },
        "scan": {
          "title": "Barcode scan",
          "intro": "USB wedge scanners type into the scan field. PLU, quantity, and scale barcodes are supported when configured.",
          "steps": [
            "Keep focus in the scan input (it refocuses after each scan).",
            "Scan a product barcode or enter a PLU and press Enter.",
            "Use quantity prefixes or scale barcodes when your venue uses them (see Settings → Scale barcode).",
            "Проверьте scan status for the last code and any unknown-PLU warnings."
          ],
          "caption": "Scan status and barcode input.",
          "fields": [
            {
              "name": "Scan input",
              "effect": "Receives wedge scanner keystrokes; resolves dish by barcode/PLU and adds to cart."
            },
            {
              "name": "Last scan",
              "effect": "Shows the most recent code for troubleshooting mis-scans."
            }
          ]
        },
        "browse": {
          "title": "Browse catalog",
          "intro": "When scanning is not enough, browse categories and dishes like a simplified menu.",
          "steps": [
            "Expand Browse if it is collapsed.",
            "Pick a category, then tap a dish to add it.",
            "Modifiers open when the dish requires them; complete the modal to add the line."
          ],
          "caption": "Browse panel for tap-to-add dishes.",
          "fields": []
        },
        "cart-pay": {
          "title": "Cart and quick checkout",
          "intro": "The cart lists lines with qty edits. Quick checkout settles with a тип оплаты without the full payment editor.",
          "steps": [
            "Adjust quantities on cart lines as needed.",
            "Выберите a тип оплаты and amount in the quick checkout panel.",
            "Нажмите Завершите to settle, or open full Payment when you need tax/скидка/tip editors."
          ],
          "caption": "Быстрый заказ cart and checkout panel.",
          "fields": [
            {
              "name": "Тип оплаты",
              "effect": "Tender method for this sale (Cash, Card, Баллы, Удалённый when configured)."
            },
            {
              "name": "Amount",
              "effect": "Tendered amount; change shows when overpaid on cash-like types."
            },
            {
              "name": "Complete",
              "effect": "Posts the sale and clears the cart for the next guest."
            },
            {
              "name": "Full payment",
              "effect": "Opens the standard payment screen for advanced adjustments."
            }
          ]
        }
      },
      "title": "Быстрый заказ",
      "intro": "Быстрый заказ (/quick) is a counter-style selling screen: scan barcodes or browse items, build a cart, and pay without a floor plan. Use it for liquor stores, bakeries, and retail-style venues."
    },
    "customer-display": {
      "sections": {
        "settings": {
          "title": "Settings card",
          "intro": "Включите the display, set idle ads, and copy the pairing link for another browser.",
          "steps": [
            "Откройте Настройки and find the Экран клиента card.",
            "Включите the display and optionally configure idle media / ads.",
            "Copy the URL сопряжения (terminal + pair token) for the guest-facing browser.",
            "Launch the display from the toolbar or Menu/Быстрый заказ when available."
          ],
          "caption": "Экран клиента Settings card.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns customer-display broadcasting on for this terminal."
            },
            {
              "name": "Idle ads / media",
              "effect": "Playlist shown when the cart is empty."
            },
            {
              "name": "Pairing URL",
              "effect": "Opens /customer-display with terminal and pair query params for a second browser without Surreal login."
            }
          ]
        },
        "screen": {
          "title": "Display screen",
          "intro": "The guest screen lists lines, modifiers, adjustments, and the grand total.",
          "steps": [
            "Open the URL сопряжения on the second monitor or tablet.",
            "Добавьте items on the POS — lines and totals update live.",
            "After pay, the display clears (thank-you briefly when configured)."
          ],
          "caption": "Customer-facing cart and total.",
          "fields": []
        }
      },
      "title": "Экран клиента",
      "intro": "The customer display shows the live cart and totals on a second screen or browser. Настройте ads and pairing in Settings, then open /customer-display with the URL сопряжения."
    },
    "ai-assistant": {
      "sections": {
        "open": {
          "title": "Open the assistant",
          "steps": [
            "Войдите on a screen where the assistant widget is allowed.",
            "Нажмите the assistant icon in the app toolbar.",
            "The panel opens with chat history, examples, and settings."
          ],
          "caption": "AI assistant panel open from the toolbar.",
          "fields": []
        },
        "ask": {
          "title": "Ask and review answers",
          "intro": "Type a question or pick an example prompt. The assistant may call tools; review results before acting.",
          "steps": [
            "Enter a prompt (e.g. today’s sales, stock on hand, customer statement).",
            "Wait for the answer; expand the panel for long responses.",
            "If a write proposal appears, review the preview and confirm or reject.",
            "Use Settings in the panel to adjust persona or preferences when available."
          ],
          "caption": "Assistant conversation with tool-backed answer.",
          "fields": [
            {
              "name": "Prompt",
              "effect": "Natural-language request; drives tool selection within your role permissions."
            },
            {
              "name": "Write proposal",
              "effect": "Suggested create/update/delete; only applied after you confirm."
            },
            {
              "name": "Examples",
              "effect": "Starter prompts grouped by category (orders, inventory, accounts, HR)."
            }
          ]
        }
      },
      "title": "ИИ-ассистент",
      "intro": "The toolbar AI assistant answers operational questions, runs read-only tools (reports, inventory, accounts), and can propose writes that you must confirm."
    },
    "license": {
      "sections": {
        "settings": {
          "title": "License Settings card",
          "steps": [
            "Откройте Настройки → License.",
            "Проверьте status (active, grace, locked) and expiry when shown.",
            "Enter license key and secret from your CRM, then Activate.",
            "If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment."
          ],
          "caption": "License card on Settings.",
          "fields": [
            {
              "name": "License key",
              "effect": "Venue key issued by CRM."
            },
            {
              "name": "Secret",
              "effect": "Paired secret for activation."
            },
            {
              "name": "Activate",
              "effect": "Calls the license API and stores status locally for enforcement."
            }
          ]
        },
        "screen": {
          "title": "License screen and lock",
          "intro": "When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.",
          "steps": [
            "Open /license or follow the lock overlay prompt.",
            "Enter key and secret, then activate.",
            "After success, continue to the normal POS routes."
          ],
          "caption": "License activation screen / lock overlay.",
          "fields": []
        }
      },
      "title": "Лицензия",
      "intro": "POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired."
    },
    "admin-qr-ordering": {
      "sections": {
        "config": {
          "title": "QR Ordering tab",
          "steps": [
            "Откройте Manage → QR Ordering.",
            "Включите self-order and set menu, payment, and table binding options.",
            "Copy or print table QR URLs for guests.",
            "Test by opening a table URL and placing a guest order."
          ],
          "caption": "QR Ordering configuration in Manage.",
          "fields": [
            {
              "name": "Enabled",
              "effect": "Turns guest QR ordering on for configured tables."
            },
            {
              "name": "Menu / order type",
              "effect": "Which catalog and order type guest orders use."
            },
            {
              "name": "Table QR URL",
              "effect": "Per-table link guests scan to start an order."
            }
          ]
        }
      },
      "title": "QR / самостоятельный заказ",
      "intro": "Manage → QR Ordering configures guest self-order links for tables. Guests order from a phone browser; tickets appear on Orders for the floor to fulfill and close."
    },
    "admin-availability": {
      "sections": {
        "panel": {
          "title": "Доступность panel",
          "steps": [
            "Откройте Manage → Доступность.",
            "Find a dish and set Available / Unavailable or a remaining sale limit.",
            "Save so Menu and Быстрый заказ hide or cap the item immediately after cache refresh.",
            "For modifier-level limits, edit the dish form → modifier availability on that parent dish."
          ],
          "caption": "Доступность maintenance panel.",
          "fields": [
            {
              "name": "Available",
              "effect": "Dish can be sold; when off, POS shows unavailable."
            },
            {
              "name": "Sale limit",
              "effect": "Maximum remaining units that can be sold today (or until reset)."
            }
          ]
        }
      },
      "title": "Доступность позиций",
      "intro": "Manage → Доступность controls sold-out state and sale limits for dishes (and modifier options on a parent dish). Staff Settings can also surface availability shortcuts."
    },
    "admin-security": {
      "sections": {
        "panel": {
          "title": "Оповещения безопасности panel",
          "steps": [
            "Откройте Manage → Оповещения безопасности.",
            "Filter by date range, user, or alert type.",
            "Open a row to see context (order, amount, reason).",
            "Use findings with Reports and Orders history for follow-up."
          ],
          "caption": "Оповещения безопасности list.",
          "fields": []
        }
      },
      "title": "Оповещения безопасности",
      "intro": "Manage → Оповещения безопасности lists sensitive actions (voids, refunds, overrides) for audit. Filter by date and user to investigate incidents."
    },
    "admin-catalog-publish": {
      "sections": {
        "panel": {
          "title": "Publish panel",
          "steps": [
            "Откройте Manage → Публикация каталога when the tab is visible.",
            "Проверьте pending catalog changes.",
            "Publish to selected branches or environments.",
            "If the tab is missing, catalog publish is disabled for this build — skip this chapter."
          ],
          "caption": "Публикация каталога panel (when enabled).",
          "fields": [
            {
              "name": "Target branches",
              "effect": "Which venues receive the published catalog snapshot."
            },
            {
              "name": "Publish",
              "effect": "Pushes HQ menu/master data to selected branches."
            }
          ]
        }
      },
      "title": "Публикация каталога",
      "intro": "Manage → Публикация каталога (env-gated) pushes HQ catalog changes to branches. The tab appears only when the build includes catalog_publish."
    },
    "inventory-master": {
      "sections": {
        "units": {
          "title": "Единицы",
          "steps": [
            "Откройте Склад → Единицы.",
            "Добавьте units (e.g. kg, L, each) with symbols as needed.",
            "Use units on items, рецептs, and purchase lines."
          ],
          "caption": "Единицы master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Unit label shown on forms and reports."
            },
            {
              "name": "Symbol",
              "effect": "Short display symbol (kg, ml, ea)."
            }
          ]
        },
        "unit-form": {
          "title": "Unit form",
          "steps": [
            "Нажмите Добавьте on the Единицы tab.",
            "Enter name and symbol, then save."
          ],
          "caption": "Add/edit unit modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required unique unit name."
            },
            {
              "name": "Symbol",
              "effect": "Optional short code for dense grids."
            }
          ]
        },
        "suppliers": {
          "title": "Поставщики",
          "steps": [
            "Откройте Склад → Поставщики.",
            "Добавьте vendor name and contact details.",
            "Link поставщикs on purchase orders and items."
          ],
          "caption": "Поставщики master list.",
          "fields": [
            {
              "name": "Name",
              "effect": "Vendor display name on POs and statements."
            },
            {
              "name": "Contact / phone / email",
              "effect": "Optional contact fields for purchasing."
            }
          ]
        },
        "supplier-form": {
          "title": "Supplier form",
          "steps": [
            "Нажмите Добавьте on the Поставщики tab.",
            "Fill name and optional contacts, then save."
          ],
          "caption": "Add/edit поставщик modal.",
          "fields": [
            {
              "name": "Name",
              "effect": "Required поставщик name."
            },
            {
              "name": "Address / tax id",
              "effect": "Optional purchasing and AP reference fields."
            }
          ]
        }
      },
      "title": "Единицы и поставщики",
      "intro": "Inventory master data: units of measure and поставщикs used on items, purchases, and производство. Создайте these before building item records."
    },
    "howto-printers": {
      "sections": {
        "step-add-printer": {
          "title": "Шаг 1 — Добавьте a принтер in Manage",
          "steps": [
            "Откройте Manage → Принтерs.",
            "Добавьте a принтер with name, type, and connection (IP/port or USB).",
            "Use Test print to confirm the device responds."
          ],
          "caption": "Manage → Принтерs — create and test.",
          "fields": [
            {
              "name": "Name / Type / Address",
              "effect": "Stored принтер record reused by кухняs and Settings."
            }
          ]
        },
        "step-print-settings": {
          "title": "Шаг 2 — Print settings (document types)",
          "steps": [
            "Откройте Manage → Print settings.",
            "Настройте Temp, Final, Кухня, Summary, and Delivery templates as needed.",
            "Save each type you use."
          ],
          "caption": "Manage → Print settings templates.",
          "fields": []
        },
        "step-kitchen-attach": {
          "title": "Шаг 3 — Attach принтер to a кухня",
          "steps": [
            "Откройте Manage → Кухняs and edit (or create) a кухня.",
            "Assign the принтер for кухня tickets.",
            "Подтвердите categories/dishes route to this кухня."
          ],
          "caption": "Кухня form with принтер attached.",
          "fields": [
            {
              "name": "Принтер",
              "effect": "Кухня KOT device; uses the Manage принтер record."
            }
          ]
        },
        "step-settings-assign": {
          "title": "Шаг 4 — Assign print types in Settings",
          "steps": [
            "Откройте Настройки → Default принтерs.",
            "Optionally enable system принтерs for this browser.",
            "Assign принтерs for temp, final, refund, delivery, and summary for this terminal/user.",
            "Сохраните."
          ],
          "caption": "Settings → принтерs assignment card.",
          "fields": [
            {
              "name": "Temp / Final / Refund / Delivery / Summary",
              "effect": "Which physical принтер handles each job type on this device."
            }
          ]
        },
        "step-verify": {
          "title": "Шаг 5 — Verify with KOT or bill",
          "steps": [
            "Откройте Меню, add a dish that routes to the кухня, tap To кухня — confirm KOT prints.",
            "Or open Payment and print temp / complete for финальный чек.",
            "If nothing prints, re-check кухня принтер, Settings assignment, and Test print."
          ],
          "caption": "FOH verify — send to кухня or print bill.",
          "fields": []
        }
      },
      "title": "Как: Принтеры от начала до конца",
      "intro": "Создайте принтерs in Manage, define print layouts, attach принтерs to кухняs, assign print types on this terminal in Settings, then verify with a KOT or final bill. See also Принтерs and print settings, Кухняs, and Settings chapters for field detail."
    },
    "howto-kitchen": {
      "sections": {
        "step-create": {
          "title": "Шаг 1 — Создайте кухня and workflow",
          "steps": [
            "Manage → Кухняs → Добавьте кухня (name, принтер).",
            "Manage → Workflows → define stages (e.g. New → Preparing → Ready).",
            "Link the workflow to the кухня."
          ],
          "caption": "Кухня and workflow setup.",
          "fields": []
        },
        "step-route": {
          "title": "Шаг 2 — Route categories or dishes",
          "steps": [
            "On the кухня (or dish/category), assign which items print/route here.",
            "Обновить кэш on Settings so floor sees routing."
          ],
          "caption": "Routing dishes/categories to the кухня.",
          "fields": []
        },
        "step-board": {
          "title": "Шаг 3 — Завершите a ticket on the board",
          "steps": [
            "From Menu, send an item To кухня.",
            "Open Кухня in the sidebar, select the station.",
            "Move the ticket through stages until done."
          ],
          "caption": "Кухня board with a live ticket.",
          "fields": []
        }
      },
      "title": "Как: Кухонные станции",
      "intro": "Создайте a кухня, define workflow stages, assign menu routing and принтерs, then run a ticket on the Кухня board."
    },
    "howto-floors-dinein": {
      "sections": {
        "step-floor": {
          "title": "Шаг 1 — Floors and tables",
          "steps": [
            "Manage → Floors → add a floor.",
            "Manage → Tables → add tables with covers capacity.",
            "Обновить кэш."
          ],
          "caption": "Floors and tables in Manage.",
          "fields": []
        },
        "step-settings": {
          "title": "Шаг 2 — Table selection Settings",
          "steps": [
            "Settings → ensure table selection is not hidden.",
            "Staff open Menu to the floor plan."
          ],
          "caption": "Table selection visible for dine-in.",
          "fields": []
        },
        "step-order-pay": {
          "title": "Шаг 3 — Order and pay",
          "steps": [
            "Нажмите a table, enter covers if prompted, add dishes.",
            "To кухня and/or Pay now → Complete."
          ],
          "caption": "Dine-in order on a table.",
          "fields": []
        }
      },
      "title": "Как: Этажи и обслуживание в зале",
      "intro": "Build floors and tables, enable table selection, take a dine-in order, and pay."
    },
    "howto-users-roles": {
      "sections": {
        "step-role": {
          "title": "Шаг 1 — Role and modules",
          "steps": [
            "Manage → Users → Roles → Add.",
            "Включите modules/tabs the role may access.",
            "Save the role."
          ],
          "caption": "Role form with module matrix.",
          "fields": []
        },
        "step-user": {
          "title": "Шаг 2 — User, PIN, shift",
          "steps": [
            "Users tab → Добавьте user; set role, PIN/password.",
            "Shifts tab → create shift hours if used.",
            "Assign shift on the user when required."
          ],
          "caption": "User form and shift assignment.",
          "fields": []
        },
        "step-login": {
          "title": "Шаг 3 — Login and confirm",
          "steps": [
            "Log out and sign in with the new PIN.",
            "Подтвердите sidebar only shows allowed modules.",
            "Attempt a restricted action to verify PIN gates."
          ],
          "caption": "Login as the new user.",
          "fields": []
        }
      },
      "title": "Как: Пользователи и роли",
      "intro": "Define a role module matrix, create a user with PIN, assign a shift, then log in and confirm permissions."
    },
    "howto-remote-payments": {
      "sections": {
        "step-type": {
          "title": "Шаг 1 — Тип оплаты + gateway",
          "steps": [
            "Manage → Тип оплатыs → Добавьте kind Удалённый.",
            "Выберите gateway (e.g. Nano, Stripe) and enter credentials.",
            "Link taxes/скидкаs if the type requires them."
          ],
          "caption": "Удалённый тип оплаты in Manage.",
          "fields": []
        },
        "step-pay": {
          "title": "Шаг 2 — Take payment on a check",
          "steps": [
            "Откройте Оплату on an order.",
            "Выберите the Удалённый type, start intent, show QR/prompt.",
            "Verify paid status and Complete."
          ],
          "caption": "Удалённый tender on the payment screen.",
          "fields": []
        }
      },
      "title": "Как: Удалённые платежи",
      "intro": "Настройте a Удалённый тип оплаты with gateway credentials, then take a remote payment on a check."
    },
    "howto-discounts-coupons": {
      "sections": {
        "step-rules": {
          "title": "Шаг 1 — Discount rules and permissions",
          "steps": [
            "Manage → Discounts → Rules / Reasons / Permissions.",
            "Создайте a скидка category/rule and who may apply it."
          ],
          "caption": "Discount rules and permissions.",
          "fields": []
        },
        "step-coupon": {
          "title": "Шаг 2 — Coupon and apply",
          "steps": [
            "Manage → Coupons → Добавьте code and value.",
            "On Payment, open Coupon, enter code, Apply.",
            "Завершите payment; check скидка reports."
          ],
          "caption": "Coupon applied on payment.",
          "fields": []
        }
      },
      "title": "Как: Скидки и купоны",
      "intro": "Создайте скидка rules and permissions, add a купон, apply at payment, and review in reports."
    },
    "howto-qr-ordering": {
      "sections": {
        "step-config": {
          "title": "Шаг 1 — Настройте QR Ordering",
          "steps": [
            "Manage → QR Ordering → enable and set menu/options.",
            "Copy a table QR URL."
          ],
          "caption": "QR Ordering configuration.",
          "fields": []
        },
        "step-guest": {
          "title": "Шаг 2 — Guest order → Orders → Closing",
          "steps": [
            "Open the URL as a guest and place an order.",
            "On POS Orders, fulfill/pay the check.",
            "On Closing, confirm self-order totals before Complete."
          ],
          "caption": "Guest order appearing on Orders.",
          "fields": []
        }
      },
      "title": "Как: QR-заказ",
      "intro": "Настройте QR Ordering, share table URLs, take a guest order, see it on Orders, and include it in closing."
    },
    "howto-closing-cycle": {
      "sections": {
        "step-settings": {
          "title": "Шаг 1 — Cycle and number policy",
          "steps": [
            "Settings → Closing cycle — set start/end for overnight venues.",
            "Settings → Number policy — invoice sequences.",
            "Save both."
          ],
          "caption": "Closing cycle and number policy.",
          "fields": []
        },
        "step-complete": {
          "title": "Шаг 2 — Operate and complete Closing",
          "steps": [
            "Sell through the business day.",
            "Откройте Закрытие — count cash, expenses, payments.",
            "Save draft or Завершите when balanced."
          ],
          "caption": "Closing complete actions.",
          "fields": []
        }
      },
      "title": "Как: Цикл закрытия",
      "intro": "Set business-day cycle and number policy, operate the day, then complete Closing."
    },
    "howto-tips": {
      "sections": {
        "step-define": {
          "title": "Шаг 1 — Tips definition",
          "steps": [
            "Manage → Users → Tips definition.",
            "Set role (and optional user) weights."
          ],
          "caption": "Tips definition panel.",
          "fields": []
        },
        "step-pay-distribute": {
          "title": "Шаг 2 — Tip at payment and distribute",
          "steps": [
            "On Payment, set Tip and Complete.",
            "Open Tip distribution — filter shift/date and settle."
          ],
          "caption": "Tip distribution screen.",
          "fields": []
        }
      },
      "title": "Как: Чаевые и распределение",
      "intro": "Define tip weights, take tip at payment, then settle on Tip distribution."
    },
    "howto-delivery": {
      "sections": {
        "step-config": {
          "title": "Шаг 1 — Delivery settings and areas",
          "steps": [
            "Open Delivery → Settings / Areas.",
            "Define zones, fees, and map options."
          ],
          "caption": "Delivery areas and settings.",
          "fields": []
        },
        "step-order": {
          "title": "Шаг 2 — Delivery order and print",
          "steps": [
            "Создайте a delivery order type check with address/phone.",
            "Apply delivery charges, pay, print delivery slip."
          ],
          "caption": "Delivery order flow.",
          "fields": []
        }
      },
      "title": "Как: Доставка",
      "intro": "Настройте delivery settings and areas, take a delivery order, charge, and print."
    },
    "howto-fiscal": {
      "sections": {
        "step-enable": {
          "title": "Шаг 1 — Включите and configure",
          "steps": [
            "Integrations → enable FBR, PRA, or KRA.",
            "Configuration → credentials and item/device sync."
          ],
          "caption": "Fiscal provider configuration.",
          "fields": []
        },
        "step-pay-queue": {
          "title": "Шаг 2 — Pay and queue retry",
          "steps": [
            "Pay an order; confirm fiscal invoice/QR when required.",
            "Integrations → Queue → retry failures after fixing config."
          ],
          "caption": "Fiscal queue retry.",
          "fields": []
        }
      },
      "title": "Как: Фискальные интеграции",
      "intro": "Включите FBR/PRA/KRA, sync devices/items, pay an order, and retry via the queue. Degrades gracefully when providers are off."
    },
    "howto-inventory-production": {
      "sections": {
        "step-master": {
          "title": "Шаг 1 — Master data and рецепт",
          "steps": [
            "Inventory → Единицы / Поставщики / Items.",
            "Recipes → create рецепт linking finished item to ingredients."
          ],
          "caption": "Recipe setup from master data.",
          "fields": []
        },
        "step-produce": {
          "title": "Шаг 2 — Production and сверка",
          "steps": [
            "Production → run a batch; review history.",
            "Кухня сверка → generate, count, verify."
          ],
          "caption": "Production run and сверка.",
          "fields": []
        }
      },
      "title": "Как: От рецепта к производству",
      "intro": "Единицы/поставщикs/items → рецепт → производство run → кухня сверка."
    },
    "howto-hr-payroll": {
      "sections": {
        "step-hire": {
          "title": "Шаг 1 — Organization and сотрудник",
          "steps": [
            "HR → Cost centers, Departments/Positions as needed.",
            "Employees → Добавьте with pay profile link.",
            "Pay → profiles and rules."
          ],
          "caption": "Employee and pay profile setup.",
          "fields": []
        },
        "step-payroll": {
          "title": "Шаг 2 — Attendance to зарплата run",
          "steps": [
            "Attendance / leave as the period progresses.",
            "Payroll → open period → create run → review adjustments → finalize."
          ],
          "caption": "Payroll period and run.",
          "fields": []
        }
      },
      "title": "Как: От найма до зарплаты",
      "intro": "Cost center → сотрудник → pay profile/rules → посещаемость → зарплата period/run."
    },
    "howto-customer-display": {
      "sections": {
        "step-enable": {
          "title": "Шаг 1 — Settings and ads",
          "steps": [
            "Settings → Экран клиента → enable, configure idle ads.",
            "Copy URL сопряжения."
          ],
          "caption": "Экран клиента settings.",
          "fields": []
        },
        "step-pair": {
          "title": "Шаг 2 — Pair and show cart",
          "steps": [
            "Open URL сопряжения on the second browser/monitor.",
            "Добавьте items on POS — display updates lines and total."
          ],
          "caption": "Paired customer display with live cart.",
          "fields": []
        }
      },
      "title": "Как: Экран клиента",
      "intro": "Включите customer display in Settings, launch/pair the second screen, show live cart totals."
    },
    "cart": {
      "sections": {
        "hold-fire": {
          "title": "Удержать and fire",
          "intro": "Удержать keeps selected new lines from кухня until you fire them. Отправить sends held lines to кухня workflows/print.",
          "steps": [
            "Выберите one or more new cart lines.",
            "Нажмите Удержать to mark them held (they stay on the check but are not sent).",
            "When ready, select held lines and tap Отправить to send to кухня."
          ],
          "caption": "Cart hold and fire actions.",
          "fields": [
            {
              "name": "Удержать",
              "effect": "Marks selected new lines as held; skips кухня send until fire."
            },
            {
              "name": "Отправить",
              "effect": "Sends held lines to кухня stages / KOT print."
            }
          ]
        },
        "seats-copy": {
          "title": "Seats and copy",
          "intro": "Seats split one table check across guests. Copy duplicates selected lines onto the current seat.",
          "steps": [
            "Use the Seat control to switch seats or add a new seat.",
            "Выберите lines and tap Copy to duplicate them on the active seat.",
            "Send or pay when all seats are ready."
          ],
          "caption": "Seat selector and copy action.",
          "fields": [
            {
              "name": "Seat",
              "effect": "Active guest seat; new lines attach to this seat."
            },
            {
              "name": "Copy",
              "effect": "Duplicates selected cart lines onto the current seat."
            }
          ]
        },
        "kot": {
          "title": "Send to кухня (KOT)",
          "intro": "To кухня saves the order and routes new (non-held) lines to кухня принтерs and boards.",
          "steps": [
            "Подтвердите lines and seats.",
            "Нажмите To кухня.",
            "New lines print/route per кухня assignment; you return to the floor when tables are used."
          ],
          "caption": "To кухня action on the cart.",
          "fields": []
        }
      }
    },
    "payment": {
      "sections": {
        "points": {
          "title": "Баллы tender",
          "intro": "When a Баллы тип оплаты exists, redeem loyalty points as tender on the check.",
          "steps": [
            "Откройте Оплату and select the Баллы тип оплаты.",
            "Enter or confirm the points amount / value to redeem.",
            "Завершите remaining balance with another tender if needed."
          ],
          "caption": "Баллы тип оплаты on the tender panel.",
          "fields": [
            {
              "name": "Баллы type",
              "effect": "Тип оплаты with kind Баллы; converts points to currency per configuration."
            }
          ]
        },
        "remote-nano": {
          "title": "Удалённый / Nano payments",
          "intro": "Удалённый тип оплатыs open a gateway flow (Stripe, Nano, M-Pesa, etc.). Guest pays on phone or wallet; POS verifies before completing.",
          "steps": [
            "Выберите a Удалённый тип оплаты configured with a gateway.",
            "Start the remote intent; show QR or phone prompt to the guest.",
            "Wait for paid status or tap Verify, then complete the check."
          ],
          "caption": "Удалённый payment / Nano QR flow.",
          "fields": [
            {
              "name": "Удалённый type",
              "effect": "Тип оплаты kind Удалённый with gateway credentials from Manage."
            },
            {
              "name": "Verify",
              "effect": "Polls gateway and appends payment when status is paid."
            }
          ]
        },
        "skip-final-receipt": {
          "title": "Skip финальный чек",
          "intro": "Print options can skip the финальный чек print on complete when the venue prefers digital-only or temp bills.",
          "steps": [
            "Настройте Settings → Print options (skip финальный чек) if available.",
            "Завершите payment as usual.",
            "Final receipt does not print when the option is enabled; temp/кухня prints still follow their rules."
          ],
          "caption": "Завершите payment with print-options affecting финальный чек.",
          "fields": []
        }
      }
    },
    "settings": {
      "sections": {
        "backup": {
          "title": "Backup and restore",
          "steps": [
            "Откройте Настройки → Backup / restore.",
            "Создайте a backup download or restore from a file when your role allows.",
            "Treat restore as destructive — confirm before overwriting."
          ],
          "caption": "Backup and restore card.",
          "fields": [
            {
              "name": "Backup",
              "effect": "Exports a restore package for this venue/database scope."
            },
            {
              "name": "Restore",
              "effect": "Imports a package; requires confirmation and appropriate permissions."
            }
          ]
        },
        "branding-theme": {
          "title": "Branding and theme",
          "steps": [
            "Open Branding to set logo and guest-facing brand assets.",
            "Open Theme to pick light/dark or accent preferences for this terminal.",
            "Save each card when finished."
          ],
          "caption": "Branding and theme cards.",
          "fields": [
            {
              "name": "Logo",
              "effect": "Uploaded mark used on receipts and customer display when enabled."
            },
            {
              "name": "Theme",
              "effect": "Terminal UI theme preference."
            }
          ]
        },
        "catalog-sync": {
          "title": "Catalog sync",
          "steps": [
            "Open Catalog sync when HQ/branch sync is enabled.",
            "Pull or push catalog updates per your topology.",
            "Обновить кэш after sync so Menu reflects changes."
          ],
          "caption": "Catalog sync card.",
          "fields": []
        },
        "pos-mode": {
          "title": "POS mode",
          "steps": [
            "Open POS mode.",
            "Выберите restaurant (floor) vs retail/quick preferences when offered.",
            "Save so this terminal opens the intended selling screen."
          ],
          "caption": "POS mode card.",
          "fields": [
            {
              "name": "Mode",
              "effect": "Controls default selling UX (floor menu vs quick order emphasis)."
            }
          ]
        },
        "scale-barcode": {
          "title": "Scale barcode",
          "steps": [
            "Open Scale barcode.",
            "Настройте PLU length, weight/price embedded barcode rules for Быстрый заказ scans.",
            "Save and test with a sample scale label."
          ],
          "caption": "Scale barcode parsing card.",
          "fields": [
            {
              "name": "PLU length / format",
              "effect": "How embedded scale barcodes map to dishes and quantities."
            }
          ]
        },
        "customer-display-card": {
          "title": "Экран клиента",
          "steps": [
            "Open Экран клиента (see Экран клиента chapter for full pairing steps).",
            "Включите and copy the URL сопряжения for the second screen."
          ],
          "caption": "Экран клиента Settings card.",
          "fields": []
        },
        "license-card": {
          "title": "License",
          "steps": [
            "Open License (see License chapter).",
            "Activate with CRM key and secret when enforcement is enabled."
          ],
          "caption": "License Settings card.",
          "fields": []
        }
      }
    },
    "settings-advanced": {
      "sections": {
        "backup-adv": {
          "title": "Backup and restore (admin)",
          "steps": [
            "Administrators use Backup / restore for venue-wide disaster recovery.",
            "Schedule offline copies; restore only with change control."
          ],
          "caption": "Backup card for administrators.",
          "fields": []
        },
        "branding-adv": {
          "title": "Branding / theme (admin)",
          "steps": [
            "Set venue branding used on prints and guest display.",
            "Align theme with brand guidelines for front-of-house terminals."
          ],
          "caption": "Branding for administrators.",
          "fields": []
        },
        "number-policy": {
          "title": "Number policy",
          "intro": "Controls invoice / order number sequences and formatting.",
          "steps": [
            "Open Number policy.",
            "Set prefixes, padding, and reset rules for document numbers.",
            "Save before go-live so fiscal and accounting sequences stay stable."
          ],
          "caption": "Number policy card.",
          "fields": [
            {
              "name": "Prefix / padding",
              "effect": "How new invoice numbers are generated."
            },
            {
              "name": "Reset rule",
              "effect": "When sequences reset (never, daily, yearly)."
            }
          ]
        },
        "pos-mode-adv": {
          "title": "POS mode and scale barcode",
          "steps": [
            "Подтвердите POS mode and scale barcode for retail terminals.",
            "Document which devices use Быстрый заказ vs floor Menu."
          ],
          "caption": "POS mode / scale settings for admins.",
          "fields": []
        }
      }
    },
    "closing": {
      "sections": {
        "qr-self-order": {
          "title": "QR / self-order in closing",
          "intro": "When QR ordering is enabled, closing can include self-order sales in payment summaries and alerts.",
          "steps": [
            "Завершите the normal cash and payment sections.",
            "Проверьте any QR / self-order totals called out on Closing.",
            "Ensure open guest orders are paid or voided before Complete."
          ],
          "caption": "Closing screen with QR / self-order consideration.",
          "fields": []
        }
      }
    },
    "session": {
      "sections": {
        "performance-notes": {
          "title": "Clock performance notes",
          "intro": "Managers can record performance notes tied to a clock session for coaching and HR follow-up.",
          "steps": [
            "Откройте Часы for the user/session.",
            "Добавьте a performance note when the control is available.",
            "Save — notes appear in HR performance views when linked."
          ],
          "caption": "Performance notes on the clock screen.",
          "fields": [
            {
              "name": "Note",
              "effect": "Free-text coaching or incident note stored against the time entry / session."
            }
          ]
        }
      }
    },
    "accounts-ledgers": {
      "sections": {
        "customer-statement": {
          "title": "Customer statement",
          "intro": "AR statement for a customer account: opening balance, movements, closing balance.",
          "steps": [
            "Откройте Учёт → Customer statement.",
            "Выберите account code / customer and date range.",
            "Проверьте lines and print or export when needed."
          ],
          "caption": "Customer statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Customer / AR account to statement."
            },
            {
              "name": "Date range",
              "effect": "Period for opening/closing balance and lines."
            }
          ]
        },
        "supplier-statement": {
          "title": "Supplier statement",
          "intro": "AP statement for a поставщик account.",
          "steps": [
            "Откройте Учёт → Supplier statement.",
            "Выберите поставщик account and period.",
            "Reconcile against vendor invoices and payments."
          ],
          "caption": "Supplier statement tab.",
          "fields": [
            {
              "name": "Account",
              "effect": "Supplier / AP account to statement."
            },
            {
              "name": "Date range",
              "effect": "Statement period."
            }
          ]
        }
      }
    },
    "inventory-items": {
      "sections": {
        "master-crosslink": {
          "title": "Link to units and поставщикs",
          "intro": "Item forms depend on Единицы and Поставщики master data. Создайте those first (Inventory → Единицы / Поставщики).",
          "steps": [
            "Ensure units and поставщикs exist (see Единицы and поставщикs chapter).",
            "On the item form, pick stock unit and default поставщик when purchasing.",
            "Save — purchases and рецептs resolve against these references."
          ],
          "caption": "Item form referencing units/поставщикs.",
          "fields": [
            {
              "name": "Unit",
              "effect": "Stock unit of measure from Единицы master."
            },
            {
              "name": "Supplier",
              "effect": "Optional default vendor from Поставщики master."
            }
          ]
        }
      }
    },
    "integrations": {
      "sections": {
        "fbr": {
          "title": "FBR (fiscal)",
          "intro": "Pakistan FBR fiscal invoice integration. Enable, configure device/credentials, then pay orders to submit fiscal invoices.",
          "steps": [
            "Откройте Интеграции → Providers and enable FBR.",
            "Настройте credentials and device mapping on Configuration.",
            "Pay a test order and confirm fiscal invoice / QR on the receipt path.",
            "Use Queue to retry failed submissions."
          ],
          "caption": "FBR provider configuration.",
          "fields": [
            {
              "name": "Credentials / POS ID",
              "effect": "FBR device and auth fields required for submission."
            }
          ]
        },
        "pra": {
          "title": "PRA (fiscal)",
          "steps": [
            "Включите PRA on Providers.",
            "Enter PRA credentials and mappings.",
            "Settle an order and verify fiscal status; retry from Queue if needed."
          ],
          "caption": "PRA provider configuration.",
          "fields": []
        },
        "kra": {
          "title": "KRA (fiscal)",
          "intro": "Kenya KRA fiscal device integration, including item sync and overrides when configured.",
          "steps": [
            "Включите KRA and open Configuration.",
            "Sync items/devices as required by the provider panel.",
            "Pay an order and confirm fiscal response; use overrides only when policy allows."
          ],
          "caption": "KRA provider configuration.",
          "fields": [
            {
              "name": "Item sync",
              "effect": "Pushes sellable items to the fiscal device catalog."
            },
            {
              "name": "Overrides",
              "effect": "Admin-only adjustments when the device requires manual correction."
            }
          ]
        },
        "quickbooks": {
          "title": "QuickBooks",
          "steps": [
            "Включите QuickBooks and connect OAuth / company.",
            "Map accounts and tax codes.",
            "Run sync and monitor Health / Queue."
          ],
          "caption": "QuickBooks configuration.",
          "fields": []
        },
        "internals-queue": {
          "title": "Internal providers and queue",
          "steps": [
            "Проверьте internal logging / accounting event providers on Providers.",
            "Open Queue for pending, retrying, and failed outbound jobs.",
            "Fix configuration, then retry failed jobs."
          ],
          "caption": "Integration queue detail.",
          "fields": []
        }
      }
    },
    "reports-ops": {
      "sections": {
        "category-map": {
          "title": "Operations report categories",
          "intro": "Reports hub groups operational packs: sales, products, payments, staff, and more.",
          "steps": [
            "Откройте Отчёты from the sidebar.",
            "Pick a category tile (e.g. Sales, Product mix, Payments).",
            "Open a sub-report, set filters, and run/print."
          ],
          "caption": "Operations reports category hub.",
          "fields": []
        },
        "sample-sales": {
          "title": "Sample: sales report",
          "steps": [
            "Open a Sales category report.",
            "Set business date or range.",
            "Run and review totals before printing."
          ],
          "caption": "Sample sales report view.",
          "fields": []
        }
      }
    },
    "reports-admin": {
      "sections": {
        "admin-category-map": {
          "title": "Administrator report packs",
          "intro": "Admin packs include fiscal, inventory valuation, and compliance-oriented reports.",
          "steps": [
            "Откройте Отчёты with an admin role.",
            "Browse administrator categories (Orders fiscal, inventory, audit).",
            "Open one pack, filter, and export/print."
          ],
          "caption": "Administrator reports categories.",
          "fields": []
        },
        "sample-fiscal": {
          "title": "Sample: Order fiscal report",
          "steps": [
            "Open Order Fiscal (or equivalent) under Orders.",
            "Filter by date and provider (FBR/PRA/KRA).",
            "Inspect fiscal invoice numbers, status, and errors."
          ],
          "caption": "Order fiscal report sample.",
          "fields": []
        }
      }
    },
    "admin-payments": {
      "sections": {
        "points-type": {
          "title": "Баллы тип оплаты",
          "steps": [
            "Откройте Manage → Тип оплатыs → Add.",
            "Set kind to Баллы and configure conversion / naming.",
            "Save — Баллы appears on Payment and Быстрый заказ."
          ],
          "caption": "Тип оплаты form with Баллы kind.",
          "fields": [
            {
              "name": "Kind: Баллы",
              "effect": "Enables loyalty points tender behavior."
            },
            {
              "name": "Name",
              "effect": "Label on the tender panel."
            }
          ]
        },
        "remote-credentials": {
          "title": "Удалённый gateway credentials",
          "intro": "Удалённый kinds show gateway picker and credential fields (API keys, Nano account, Stripe, etc.).",
          "steps": [
            "Добавьте or edit a тип оплаты with kind Удалённый.",
            "Выберите gateway (Nano, Stripe, M-Pesa, …).",
            "Fill credentials and test on a low-value order."
          ],
          "caption": "Удалённый тип оплаты credentials.",
          "fields": [
            {
              "name": "Gateway",
              "effect": "Удалённый adapter used at payment time."
            },
            {
              "name": "API keys / account",
              "effect": "Provider secrets stored on the тип оплаты."
            }
          ]
        }
      }
    },
    "admin-overview": {
      "sections": {
        "new-tabs": {
          "title": "Additional Manage tabs",
          "intro": "Beyond menus and users, Manage includes Доступность, QR Ordering, Оповещения безопасности, and Публикация каталога (when enabled).",
          "steps": [
            "Scroll the Manage tab bar to find Доступность, QR Ordering, Оповещения безопасности.",
            "Open Публикация каталога only when your build shows the tab.",
            "See the dedicated chapters for each tab."
          ],
          "caption": "Manage tab bar including Wave 11 tabs.",
          "fields": []
        }
      }
    }
  }
};
