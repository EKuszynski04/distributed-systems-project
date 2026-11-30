var dropdown = document.getElementById("QuestionDropDownMenu")
let questionButton = document.getElementById("QuestionBtn")
let questionText = document.getElementById("QuestionText")
let answerBtn1 = document.getElementById("Answer1Btn")
let answerBtn2 = document.getElementById("Answer2Btn")
let answerBtn3 = document.getElementById("Answer3Btn")
let answerBtn4 = document.getElementById("Answer4Btn")
let resultLabel = document.getElementById("ResultText")
let quesitonContainer = document.querySelector(".questions");
let btnList = [answerBtn1,answerBtn2,answerBtn3,answerBtn4]
let answers = []
let correctAnswerIndex = 0;
let correctAnswer = 0;
let btnTapped = false

answerBtn1.addEventListener('click', () => checkIfCorrect(btnList,btnList.at(0)))
answerBtn2.addEventListener('click',() => checkIfCorrect(btnList,btnList.at(1)))
answerBtn3.addEventListener('click',() => checkIfCorrect(btnList,btnList.at(2)))
answerBtn4.addEventListener('click', () =>checkIfCorrect(btnList,btnList.at(3)))

questionButton.addEventListener('click', displayQuestion)
dropdown.onchange=addCategories(dropdown)
dropdown.onclick=getCategories(dropdown)

async function displayQuestion(){
    quesitonContainer.style.display = "flex"
    let questionType = document.getElementById("QuestionDropDownMenu").value
    if(questionType == "Any")
    {
        questionJson = await getQuestionAndAnswers("")
    }
    else
    {
        questionJson = await getQuestionAndAnswers(questionType)
    }
    questionText.textContent = questionJson[0].question + `(${questionJson[0].questionType})`
    correctAnswerIndex = questionJson[0].correctAnswer - 1
    answers = [questionJson[0].answer1,questionJson[0].answer2,questionJson[0].answer3,questionJson[0].answer4]
    correctAnswer = answers[correctAnswerIndex]
    answers.sort(() => Math.random() - 0.5 )
    btnTapped = false
    resultLabel.innerText = ""

    btnList.at(0).textContent = answers.at(0)
    btnList.at(0).style.backgroundColor = "white"
    btnList.at(1).textContent = answers.at(1)
    btnList.at(1).style.backgroundColor = "white"
    btnList.at(2).textContent = answers.at(2)
    btnList.at(2).style.backgroundColor = "white"
    btnList.at(3).textContent = answers.at(3)
    btnList.at(3).style.backgroundColor = "white"
}

async function checkIfCorrect(buttonList,buttonObject) {
    let correctBtn
    buttonList.forEach(button => {
        if(button.textContent == correctAnswer)
        {
            button.style.backgroundColor = "green"
            correctBtn = button
        }
        else
        {
            button.style.backgroundColor = "red"
        }
    });
    if(!btnTapped)
    {
        if(buttonObject == correctBtn)
            {
                resultLabel.innerText = "Correct!"
                btnTapped = true
            }
            else
            {
                resultLabel.innerText = "Wrong!"
                btnTapped = true
            }
    }
    

}

async function getQuestionAndAnswers(category) {
    let URL = "/question/"
    URL = URL + category.toString()

    try{
        const payload = await fetch(URL)
        if(!payload.ok)
        {
            return []
        }
         else
        {
            const questions = await payload.json()
            return questions
        }
    }
    catch(err)
    {
     console.log(`Error with getting Categories: ${err}`)
    }
}

async function getCategories(){
    let categoryURL = "/categories"

    try{
        const payload = await fetch(categoryURL)
        if(!payload.ok)
        {
            return []
        }
         else
        {
            const categories = await payload.json()
            return categories
        }
    }
    catch(err)
    {
     console.log(`Error with getting Categories: ${err}`)
    }
}

async function addCategories(dropdownmenu){
    let categories = await getCategories()
    var newCategory
    for(let i = 0; i < categories.length; i++)
    {
        newCategory = document.createElement('option')
        newCategory.textContent = (categories[i]).toString()
        dropdownmenu.appendChild(newCategory);
    }
}