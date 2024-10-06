import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// import { viteStaticCopy } from 'vite-plugin-static-copy'

export default defineConfig({
	plugins: [react()],
})
// export default defineConfig({
// 	plugins: [
// 		viteStaticCopy({
// 			targets: [
// 				{
// 					src: 'src/content.js',
// 					dest: '',
// 				},
// 			],
// 		}),
// 		react(),
// 	],
// })

// ********************************************************************************************************************
// import { defineConfig } from 'vite'
// import react from '@vitejs/plugin-react'
// import { resolve } from 'path'

// export default defineConfig({
//   build: {
//     rollupOptions: {
//       input: {
//         // Entry points for different parts of the extension
//         main: resolve(__dirname, 'src/main.tsx'), // Popup or main UI
//         contentScript: resolve(__dirname, 'src/contentScript.ts'), // Content script
//         background: resolve(__dirname, 'src/background.ts'), // Background script
//         popup: resolve(__dirname, 'src/popup.html'), // Popup
//       },
//       output: {
//         entryFileNames: '[name].js' // Ensure output files are correctly named
//       }
//     }
//   },
//   plugins: [react()],
// })
