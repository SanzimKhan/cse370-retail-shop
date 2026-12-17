-- =====================================================================
-- Retail Shop Management System  -  database schema (MySQL / MariaDB)
-- Follows our approved relational schema one table at a time.
-- Run:  mysql -u root < schema.sql      (or paste into phpMyAdmin)
-- =====================================================================

DROP DATABASE IF EXISTS retail_shop;
CREATE DATABASE retail_shop;
USE retail_shop;

-- ---------- Staff side ----------

CREATE TABLE role (
    role_id   INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE staff (
    staff_id      INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    full_name     VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'active',   -- active / inactive
    role_id       INT NOT NULL,
    FOREIGN KEY (role_id) REFERENCES role(role_id)
);

-- Disjoint specialization of STAFF: a staff member is in exactly one of these.
CREATE TABLE admin (
    staff_id INT PRIMARY KEY,
    FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
);

CREATE TABLE cashier (
    staff_id INT PRIMARY KEY,
    FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
);

-- ---------- Inventory ----------

CREATE TABLE product_variant (
    sku           VARCHAR(30) PRIMARY KEY,
    size          VARCHAR(10)  NOT NULL,
    color         VARCHAR(30)  NOT NULL,
    quantity      INT          NOT NULL DEFAULT 0,
    selling_price DECIMAL(10,2) NOT NULL
);

-- ---------- Purchases (stock coming IN, recorded by an admin) ----------

CREATE TABLE purchase (
    p_id          INT AUTO_INCREMENT PRIMARY KEY,
    purchase_date DATE NOT NULL,
    amount        DECIMAL(10,2) NOT NULL DEFAULT 0,
    status        VARCHAR(20) NOT NULL DEFAULT 'ordered',  -- ordered / received
    admin_id      INT NOT NULL,
    FOREIGN KEY (admin_id) REFERENCES admin(staff_id)
);

CREATE TABLE purchase_item (
    p_id      INT NOT NULL,
    sku       VARCHAR(30) NOT NULL,
    quantity  INT NOT NULL,
    unit_cost DECIMAL(10,2) NOT NULL,
    subtotal  DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (p_id, sku),
    FOREIGN KEY (p_id) REFERENCES purchase(p_id) ON DELETE CASCADE,
    FOREIGN KEY (sku)  REFERENCES product_variant(sku)
);

-- ---------- Sales (stock going OUT, processed by any staff) ----------

CREATE TABLE sale (
    invoice_no INT AUTO_INCREMENT PRIMARY KEY,
    sale_date  DATETIME NOT NULL,
    discount   DECIMAL(10,2) NOT NULL DEFAULT 0,
    total      DECIMAL(10,2) NOT NULL,
    status     VARCHAR(20) NOT NULL DEFAULT 'completed',  -- completed / returned
    staff_id   INT NOT NULL,
    FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
);

CREATE TABLE sale_item (
    invoice_no        INT NOT NULL,
    sku               VARCHAR(30) NOT NULL,
    quantity          INT NOT NULL,
    unit_price        DECIMAL(10,2) NOT NULL,
    unit_cost_at_sale DECIMAL(10,2) NOT NULL,  -- remembered so profit stays correct later
    subtotal          DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (invoice_no, sku),
    FOREIGN KEY (invoice_no) REFERENCES sale(invoice_no) ON DELETE CASCADE,
    FOREIGN KEY (sku)        REFERENCES product_variant(sku)
);

CREATE TABLE payment (
    pay_id     INT AUTO_INCREMENT PRIMARY KEY,
    invoice_no INT NOT NULL,
    method     VARCHAR(20) NOT NULL,      -- cash / card / bkash
    amount     DECIMAL(10,2) NOT NULL,
    pay_date   DATETIME NOT NULL,
    FOREIGN KEY (invoice_no) REFERENCES sale(invoice_no) ON DELETE CASCADE
);

-- ---------- Returns ----------

CREATE TABLE prod_return (
    return_id   INT AUTO_INCREMENT PRIMARY KEY,
    invoice_no  INT NOT NULL,
    staff_id    INT NOT NULL,
    return_date DATETIME NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'completed',
    FOREIGN KEY (invoice_no) REFERENCES sale(invoice_no),
    FOREIGN KEY (staff_id)   REFERENCES staff(staff_id)
);

CREATE TABLE return_item (
    return_id     INT NOT NULL,
    sku           VARCHAR(30) NOT NULL,
    invoice_no    INT NOT NULL,
    quantity      INT NOT NULL,
    refund_amount DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (return_id, sku),
    FOREIGN KEY (return_id) REFERENCES prod_return(return_id) ON DELETE CASCADE,
    -- a returned line must be a line that was actually sold on that invoice
    FOREIGN KEY (invoice_no, sku) REFERENCES sale_item(invoice_no, sku)
);

-- ---------- Expenses ----------

CREATE TABLE expense_category (
    cat_id INT AUTO_INCREMENT PRIMARY KEY,
    name   VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE expense (
    expense_id   INT AUTO_INCREMENT PRIMARY KEY,
    amount       DECIMAL(10,2) NOT NULL,
    expense_date DATE NOT NULL,
    description  VARCHAR(255),
    cat_id       INT NOT NULL,
    staff_id     INT NOT NULL,
    FOREIGN KEY (cat_id)   REFERENCES expense_category(cat_id),
    FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
);

-- ---------- Starting data (staff accounts are added by seed.py) ----------

INSERT INTO role (role_name) VALUES ('Admin'), ('Cashier');

INSERT INTO product_variant (sku, size, color, quantity, selling_price) VALUES
('TSH-BLK-M', 'M',  'Black', 0, 450.00),
('TSH-BLK-L', 'L',  'Black', 0, 450.00),
('TSH-WHT-M', 'M',  'White', 0, 450.00),
('JNS-BLU-32','32', 'Blue',  0, 1200.00),
('JNS-BLU-34','34', 'Blue',  0, 1200.00),
('PLO-RED-L', 'L',  'Red',   0, 650.00);

INSERT INTO expense_category (name) VALUES ('Rent'), ('Electricity'), ('Salary'), ('Others');
