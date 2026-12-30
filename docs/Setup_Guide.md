# Run the Project on Your Own PC
CSE370, Retail Shop Management System. For Windows. Follow the steps in order. The first time needs internet for the downloads.

## 1. Install these four programs

| Program | Get it from | Note |
|---|---|---|
| XAMPP | apachefriends.org | Gives us MySQL and phpMyAdmin |
| Python 3 | python.org | Tick **Add python.exe to PATH** in the installer |
| Node.js (LTS) | nodejs.org | Version 22.12 or newer |
| Git | git-scm.com | Keep the default options |

Close and reopen VS Code or the terminal after installing. Then check:

```
python --version
node --version
git --version
```

Each line must print a version number.

## 2. Download the project from GitHub

The repository is private, but your GitHub account already has access (Mahir: Senpai499, Mafi: zannat-lab). Open a terminal in the folder where you want the project:

```
git clone -b feature/complete-project https://github.com/SanzimKhan/cse370-retail-shop.git
cd cse370-retail-shop
```

If a GitHub window opens, choose **Sign in with your browser** and use the account named above.

**Did you clone it before?** Then do not clone again. Open that folder and run:

```
git fetch
git switch feature/complete-project
git pull
```

## 3. Install the packages (one time)

```
python -m pip install -r backend/requirements.txt
npm install --prefix frontend
```

## 4. Start MySQL and create the database

1. Open **XAMPP Control Panel** and click **Start** beside **MySQL**. It must turn green.
2. In the project folder, run this one time:

```
npm run seed
```

It should end with "Database retail_shop is ready".

> Warning: npm run seed deletes all data in retail_shop and builds it again. Run it the first time, or when you want a clean start. Never run it during the demo.

## 5. Start the app (every time)

MySQL must be green in XAMPP. Open **two** terminals in the project folder and leave both open.

Terminal 1, the backend:
```
npm run backend
```

Terminal 2, the pages:
```
npm run dev
```

Open **http://localhost:5173** in the browser.

| Login | Username | Password |
|---|---|---|
| Admin | admin | admin123 |
| Cashier | cashier | cashier123 |

To stop, press **Ctrl + C** in both terminals.

## 6. Check that it works

1. Log in as admin. Open **Purchases**, choose a product, quantity 10, cost 250, and click **Save purchase**.
2. Click **Mark received**. Stock starts at 0, so nothing can be sold before this.
3. Open **New Sale**, add the product and click **Complete sale**.
4. Look at terminal 1. You will see the `SQL> ...` lines.
5. To see the tables, also start **Apache** in XAMPP and open http://localhost/phpmyadmin, then `retail_shop`.

Each PC has its own database. Data you add does not appear on the others.

## 7. If something goes wrong

| Problem | Fix |
|---|---|
| `python` or `git` is not recognized | Install it again (tick PATH for Python), then reopen the terminal |
| npm: running scripts is disabled on this system | Use **Command Prompt** instead of PowerShell |
| Repository not found | You are signed in to another GitHub account. Sign in with the account in step 2 |
| `No module named flask` | Run the pip command in step 3 again |
| `vite` is not recognized | Run the npm install command in step 3 again |
| Could not read package.json | You are in the wrong folder. Run `cd cse370-retail-shop` |
| Can't connect to MySQL server | Start MySQL in XAMPP |
| Unknown database retail_shop | Run `npm run seed` |
| Access denied for user root | Your MySQL has a password. Write it in `backend/db.py` |
| Page says Backend is not running | Start MySQL, then `npm run backend` |
| Found another Vite dev process | It is already running in another terminal. Press Ctrl + C there first |
| MySQL does not turn green | Another MySQL may be using port 3306. Stop it in Task Manager, then try again |

If you are still stuck, send Sanzim a screenshot of the whole terminal.
