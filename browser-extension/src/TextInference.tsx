import './App.css'
import React, { useState, ChangeEvent } from 'react'
import { inference } from './util/inference.js'
import { columnNames } from './util/inference.js'

// Define the types for the props and state
interface TextInputAreaProps {}

interface TextInputAreaState {
	text: string
	// data: (string | number)[][] | (string | number)[] // Replace 'any' with the appropriate type for your data
	data: string | number | (string | number)[][] | unknown[][]
	// latency: number
	latency: string | number | (string | number)[][] | unknown[][]
}

const TextInputArea: React.FC<TextInputAreaProps> = () => {
	const [state, setState] = useState<TextInputAreaState>({
		text: 'Enter text to classify emotion, model trained on English text.',
		data: columnNames,
		latency: 0.0,
	})

	const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
		const newText = event.target.value
		console.log(newText)
		inference(newText).then(result => {
			console.log(result)
			setState({
				text: newText,
				data: result[1],
				latency: result[0],
			})
		})
	}

	return (
		<div className="App">
			<header className="App-header">
				<em>In-Browser Transformer Inference</em>
				{/* Display data and latency  */}
				<p>
					<strong>Output:</strong>
					<br />
					{state.data[0]}
					<br />
					{state.data[1]}
					<br />
					<strong>Latency: </strong>
					{state.latency} ms
				</p>
				<textarea
					rows={8}
					cols={24}
					className="App-textarea"
					name="message"
					placeholder={state.text}
					autoFocus
					onChange={handleChange}
				></textarea>
			</header>
		</div>
	)
}

export default TextInputArea
