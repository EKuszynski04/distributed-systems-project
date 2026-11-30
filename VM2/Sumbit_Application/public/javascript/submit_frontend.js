

var dropdown = document.getElementById("SubmitDropDownMenu")
let newCategoryBox = document.getElementById("newCategory")
let questionTextBox = document.getElementById("QuestionText")
let answerBox1 = document.getElementById("answer1")
let answerBox2 = document.getElementById("answer2")
let answerBox3 = document.getElementById("answer3")
let answerBox4 = document.getElementById("answer4")
let correctAnswerBox = document.getElementById("correctAnswer")
let submitButton = document.getElementById("submitButton")
let feedbacktext = document.getElementById("feedbacktext")


let categories = []
let questionJson = {
    category: "",
    questionText: "",
    answers: {answer1: "",
        answer2: "",
        answer3: "",
        answer4: "" ,},
    correctAnswer: "" ,

}


submitButton.addEventListener('click', gatherData)
dropdown.onchange=checkNewCategory;
dropdown.onclick=addCategories;

async function submitQuestion(json){
    let URL = "/submit"
    try{
        const payload = await fetch(URL, {method: "POST",  headers: {"Content-Type": "application/json"  }, body: JSON.stringify(json) })
        if(!payload.ok)
        {
            console.log("Error with POST call (/submit)")
            displayFeedbackText("Error with submitting joke", "red")
        }
        else
        {
            console.log("POST Correct")
            displayFeedbackText("Submitting complete", "green")
    
        }

    }
    catch(err)
    {
     console.log(`Error submitting data: ${err}`)
    }
}


async function addCategories(){

  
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
            dropdown.appendChild(newtype);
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

function gatherData() {

    if(dropdown.value != "New")
    {
        questionJson.category = dropdown.value

    }
    else
    {
        questionJson.category = newCategoryBox.value
    }
    questionJson.questionText = questionTextBox.value
    questionJson.answers.answer1 = answerBox1.value
    questionJson.answers.answer2 = answerBox2.value
    questionJson.answers.answer3 = answerBox3.value
    questionJson.answers.answer4 = answerBox4.value
    questionJson.correctAnswer = correctAnswerBox.value
    validateQuestion()

}


async function validateQuestion(){
    let isComplete = true
    if(parseInt(questionJson.correctAnswer) > 4 || parseInt(questionJson.correctAnswer) < 0 )
    {
        isComplete = false
        displayFeedbackText("Please fix correct answer field","red")
    }
    else
    {
        Object.values(questionJson).forEach(attribute => {
            console.log(typeof(attribute))
            if(attribute == "")
            {
                isComplete = false
                displayFeedbackText("Please fill empty fields","red")
    
            }
            else if (typeof(attribute) == "object")
            {
                Object.values(attribute).forEach(innerAttribute => { 
                    if(innerAttribute == "")
                    {
                        isComplete = false
                        displayFeedbackText("Please fill empty fields","red")
                    }
                 });
            }
        });
    }
    if(isComplete)
    {
        displayFeedbackText("Question Submitted","green")
        submitQuestion(questionJson);
    }
}

async function displayFeedbackText(message,colour) {
    feedbacktext.textContent = message
    feedbacktext.style.display = "block"
    feedbacktext.style.color = colour
    setTimeout(() => { feedbacktext.style.display = "none"; 
    feedbacktext.style.color = "white" },3000)
}

async function checkNewCategory(){
    if(dropdown.value == "New")
    {
        newCategoryBox.style.display = "block"
    }
    else
    {
        newCategoryBox.style.display = "none"
    }
}

