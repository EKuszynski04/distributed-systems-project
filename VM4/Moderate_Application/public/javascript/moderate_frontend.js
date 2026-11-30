
let waitText = document.getElementById("waitingText")
let categoryName = document.getElementById("CategoryName")
let questionLabel = document.getElementById("questionLabel")
let answer1Label = document.getElementById("answer1Label")
let answer2Label = document.getElementById("answer2Label")
let answer3Label = document.getElementById("answer3Label")
let answer4Label = document.getElementById("answer4Label")
let dropdownmenu = document.getElementById("dropdownmenu")
let questionBox = document.getElementById("question")
let answer1Box = document.getElementById("answer1")
let answer2Box = document.getElementById("answer2")
let answer3Box = document.getElementById("answer3")
let answer4Box = document.getElementById("answer4")
let correctAnswerText = document.getElementById("correctAnswerText")
let userCorrectAnswerText = document.getElementById("userCorrectAnswerText")
let correctAnswerInput = document.getElementById("correctAnswer")
let submitButton = document.getElementById("submitButton")
let rejectButton = document.getElementById("rejectButton")
let feedbacktext = document.getElementById("feedbacktext")
let categoryTextBox = document.getElementById("categoryTextBox")

let isListening = true;
let colorChange = true;

let categories = []

const DURATION_SHORT = 2000
const DURATION_LONG = 3000

let newQuestionJson;
let allQuestionProperties = ["category","questionText","answer1","answer2","answer3","answer4","correctAnswer"]

document.addEventListener("DOMContentLoaded", listenForQuestions)
submitButton.addEventListener('click', semdModerateQuestion)
rejectButton.addEventListener('click', rejectQuestions)
categoryTextBox.addEventListener('input', () => updateQuesitonJson(categoryTextBox, 'text', allQuestionProperties[0]));
dropdownmenu.addEventListener('change', () => updateQuesitonJson(dropdownmenu, 'dropdown', allQuestionProperties[0]));
questionBox.addEventListener('input', () => updateQuesitonJson(questionBox, 'text', allQuestionProperties[1]));
answer1Box.addEventListener('input', () => updateQuesitonJson(answer1Box, 'text', allQuestionProperties[2]));
answer2Box.addEventListener('input', () => updateQuesitonJson(answer2Box, 'text', allQuestionProperties[3]));
answer3Box.addEventListener('input', () => updateQuesitonJson(answer3Box, 'text', allQuestionProperties[4]));
answer4Box.addEventListener('input', () => updateQuesitonJson(answer4Box, 'text', allQuestionProperties[5]));
correctAnswerInput.addEventListener('change', () => updateQuesitonJson(correctAnswerInput, 'range', allQuestionProperties[6]));

async function listenForQuestions(){
    console.log("im listening");
    colorChange ? waitText.style.color = "goldenrod" : waitText.style.color = "yellowgreen"
    colorChange = !colorChange;
    waitText.style.display = "block"
    displayModerateUI(false)
    await getQuestions();
}

async function getQuestions(){
    let URL = "/moderate"
    colorChange ? waitText.style.color = "goldenrod" : waitText.style.color = "yellowgreen"
    colorChange = !colorChange;
    try{
        const payload = await fetch(URL)
        if(!payload.ok)
        {
            let errorText = await payload.text()
            console.log(`Error with GET call (/moderate) : ${errorText}`)
            displayFeedbackText(`${errorText}`, "yellow",DURATION_SHORT)
            setTimeout(async() => {await getQuestions();},2000)
        }
        else
        {

            console.log("GET /moderate Correct")
            displayFeedbackText("Connected to submit service", "green",0)
            let data = await payload.text()
            console.log(`Payload: ${data}`)
            console.log(`Payload typeof: ${typeof(data)}`)
            if(data == "null" || !data)
            {
                displayFeedbackText("No question found", "red",DURATION_LONG)
                setTimeout(async() => {await getQuestions();},2000)
            }
            else
            {
                newQuestionJson = JSON.parse(data)
                waitText.style.display = "none"
                console.log("SUCCCCCCCCCCESSSSSSSSSSSSSSSSSSSSSSSSS")
                userCorrectAnswerText.textContent = `User Selected Correct Answer: ${newQuestionJson.correctAnswer}`
                setUIValues()
                setTimeout(() => {displayModerateUI(true);
                },DURATION_SHORT)

            }
            //newQuestionJson = payload

    
        }

    }
    catch(err)
    {
     console.log(`Error submitting data: ${err}`)
     
    }
}

async function semdModerateQuestion(){
    let URL = "/moderate"
    try{
        const payload = await fetch(URL, {method: "POST",  headers: {"Content-Type": "application/json"  }, body: JSON.stringify(newQuestionJson) })
        if(!payload.ok)
        {
            let error = await payload.text
            console.log("Error with POST call (/moderate)")
            displayFeedbackText(`Error with moderating joke: ${error}`, "red",DURATION_LONG)
        }
        else
        {
            let confirmationMsg = await payload.text
            console.log("POST Correct")
            displayFeedbackText(`Moderating complete: ${confirmationMsg}`, "green",DURATION_LONG)
            setTimeout(async () => {await listenForQuestions()},DURATION_LONG*2)
    
        }

    }
    catch(err)
    {
     console.log(`Error submitting data: ${err}`)
    }
}

async function displayFeedbackText(message,colour,time) {
    feedbacktext.textContent = message
    feedbacktext.style.display = "block"
    feedbacktext.style.color = colour
    setTimeout(() => { feedbacktext.style.display = "none"; 
    feedbacktext.style.color = "white" },time)
}

async function displayModerateUI(visible)
{
    let displayOpton = visible ? "block" : "none";
    categoryName.style.display = displayOpton
    dropdownmenu.style.display = displayOpton
    questionBox.style.display = displayOpton
    answer1Box.style.display = displayOpton
    answer2Box.style.display = displayOpton
    answer3Box.style.display = displayOpton
    answer4Box.style.display = displayOpton
    correctAnswerText.style.display = displayOpton
    userCorrectAnswerText.style.display = displayOpton
    correctAnswerInput.style.display = displayOpton
    submitButton.style.display = displayOpton
    rejectButton.style.display = displayOpton
    questionLabel.style.display = displayOpton
    answer1Label.style.display = displayOpton
    answer2Label.style.display = displayOpton
    answer3Label.style.display = displayOpton
    answer4Label.style.display = displayOpton
    categoryTextBox.style.display = displayOpton
    await addCategories()
}

function setUIValues() {
    categoryName.textContent = `Category Name: ${newQuestionJson.category}`
    dropdownmenu.value = newQuestionJson.category
    questionBox.value = newQuestionJson.questionText
    answer1Box.value = newQuestionJson.answers.answer1.toString()
    answer2Box.value = newQuestionJson.answers.answer2.toString()
    answer3Box.value = newQuestionJson.answers.answer3.toString()
    answer4Box.value = newQuestionJson.answers.answer4.toString()
    correctAnswerInput.value = newQuestionJson.correctAnswer
    correctAnswerText.textContent = `Moderator Selected Correct Answer: ${newQuestionJson.correctAnswer}`

}

function updateQuesitonJson(HTMLelement,propertyType,questionAttribute){
    if(propertyType == "text")
    {

        if(HTMLelement.value != "")
        {
            console.log(questionAttribute)
            let found = false
            Object.keys(newQuestionJson).forEach(attribute => {
                if(attribute == "answers" && questionAttribute.includes("answer") && found == false)
                {
                    console.log("answers executed")
                    newQuestionJson["answers"][questionAttribute] = HTMLelement.value;
                    found = true
                    setUIValues()
                }
            });   

            if(!found)
            {
                newQuestionJson[questionAttribute] = HTMLelement.value;
                setUIValues()
            }

        }
    }
    else if(propertyType == "range")
    {
        if(HTMLelement.value <= 4 && HTMLelement.value >= 1)
        {
            newQuestionJson.correctAnswer = HTMLelement.value
            console.log(`questionJSON corret answer: ${HTMLelement.value}`)
            setUIValues()
        }
        else
        {
            newQuestionJson.correctAnswer = 1
        }
    }
    else
    {
        if(HTMLelement.value != "New")
        {
            newQuestionJson.category = HTMLelement.value
            categoryTextBox.style.display = "none"
            console.log(`questionJSON category: ${HTMLelement.value}`)
            setUIValues()
        }
        else
        {
            categoryTextBox.style.display = "block"
            if(categoryTextBox.value != "")
            {
                newQuestionJson.category = categoryTextBox.value 
            }
            else
            {
                newQuestionJson.category = HTMLelement.value 
            }
            console.log(`questionJSON category: ${categoryTextBox.value}`)
            setUIValues()
        }


    }
}


async function addCategories() {
    categoryTextBox.style.display = "none"
 let newCategories = await getCategories()
    for(let i = 0; i < newCategories.length; i++)
    {
        let isRepeat = false;
        categories.forEach(category => {
            if(newCategories[i] == category)
            {
                isRepeat = true
            }
        });
        if(!isRepeat)
        {
            newtype = document.createElement('option')
            newtype.textContent = (newCategories[i]).toString()
            dropdownmenu.appendChild(newtype);
            categories.push(newCategories[i])
        }

    }
}


async function getCategories() {
    let URL = "/categories"
    let newCategoryList = []
    try{
        const payload = await fetch(URL)
        if(payload.ok)
        {
            newCategoryList = await payload.json()
            return newCategoryList
        }
        else
        {
            return []
        }

    }
    catch(err)
    {
        console.log(`Error with payload: ${err}`)
        return []
    }
}


async function rejectQuestions() {
    setTimeout(async () => {await listenForQuestions()},DURATION_SHORT*2)
    
}
