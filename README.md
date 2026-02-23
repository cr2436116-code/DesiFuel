# DesiFuel

South Asian athlete meal tracking app: log desi meals (with photos), track macros + calories, set goals, and monitor weekly progress.

## Run locally

```bash
npm install
npm start
```

## What’s included

- **Meal logging**: meal name, portion, oil level (Low/Medium/High), optional meal photo
- **Macro + calorie insights**: searchable **IFCT 2017** foods (official Indian Food Composition Tables) + macro-based calorie math for custom meals
- **Goals**: calorie/protein targets, weight goal, routine + “Cut/Maintain/Bulk” mode
- **Weekly tracking**: weight, running distance, steps (last 7 days)
- **Weekly weigh-ins**: add weigh-ins and see trend
- **Persistence**: local storage for meals, goals, weekly metrics, and weigh-ins

## Nutrition database (IFCT 2017)

This app uses the open IFCT 2017 dataset packages (`ifct2017` / `@ifct2017/compositions`) derived from:

- Longvah, T., Ananthan, R., Bhaskarachary, K. and Venkaiah, K. (2017). *Indian Food Composition Tables 2017*. National Institute of Nutrition, ICMR, Hyderabad.

Implementation detail:
- IFCT energy (`enerc`) is **kJ per 100g**. The app converts **kJ → kcal** using \(1\ \text{kcal} = 4.184\ \text{kJ}\).
- A lightweight JSON (`src/data/ifct-lite.json`) is generated from `@ifct2017/compositions/index.csv` via `scripts/build-ifct-lite.js` (runs automatically on `npm start` / `npm run build`).

## Deploy to Vercel (CLI)

1. Install Vercel CLI (once):

```bash
npm i -g vercel
```

2. From this project folder:

```bash
vercel
```

3. For production:

```bash
vercel --prod
```

Vercel will use:
- **Build command**: `npm run build`
- **Output directory**: `build`

These are also set in `vercel.json`.

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
