const mongoose = require('mongoose')

const hostname = process.env.MONGO_HOST  || 'mongo';
const port = process.env.MONGO_PORT  || 27017;
const db_name = process.env.MONGO_DATABASE  || 'quiz';

const categorySchema = new mongoose.Schema({
    categoryID: {
        type: Number,
        required: true,
    },
    category_name: {
        type: String,
        required: true,
    }
}
)

const questionSchema = new mongoose.Schema({
    questionID: {
        type: Number,
        required: true,
    },
    categoryID: {
        type: Number,
        required: true,
    },
    question: {
        type: String,
        required: true,
    },
    answerID: {
        type: Number,
        required: true,
    },

}
)

const answerSchema = new mongoose.Schema({
    answerID: {
        type: Number,
        required: true,
    },
    answer_response_1: {
        type: String,
        required: true,
    },
    answer_response_2: {
        type: String,
        required: true,
    },
    answer_response_3: {
        type: String,
        required: true,
    },
    answer_response_4: {
        type: String,
        required: true,
    },
    correct_answer_response: {
        type: Number,
        required: true,
    },
}
)

const collectionQuestion = mongoose.model(`question`, questionSchema)
const collectionCategory = mongoose.model(`category`, categorySchema)
const collectionAnswer = mongoose.model(`answer`, answerSchema)

const conStr = `mongodb://${hostname}:${port}/${db_name}`

async function createConnection() {
    try {
      // Connect to MongoDB using Mongoose
      await mongoose.connect(conStr)
      const dbName =  mongoose.connection.name
      console.log(`Successfully connected to MongoDB ${dbName} database`)
    } catch (err) {
      console.error('Error connecting to MongoDB:', err);
    }
}

async function checkConnection() {
    const connection = mongoose.connection.readyState
    if(connection == 1)
    {
        return true
    }
    else
    {
        console.log("Not connected")
        return false
    }

}

async function getAllCategories(){

    try {
        let newCategories = []
        const categories = await collectionCategory.find() 
        
        if (categories.length == 0)
        {
            throw ('Not found')
        } 
        else
        {
            categories.forEach(category => {
                newCategories.push(category)
            });
            console.log(`list: ${newCategories}`)
            return newCategories
        }
    }
    catch (err)
    {
        throw (err)
    }
}



async function getSpecificQuestions(category,range){
    try{
        let size = 0
        let questions = []
        let resultList = []
        let categories = await collectionCategory.find({ category_name: category})
        console.log(`Categories: ${categories}`)

        if(categories.length != 0)
        {
            let newCategoryID = categories[0].categoryID
            resultList = await collectionQuestion.find({categoryID: newCategoryID })
            console.log(`results: ${resultList}`)
        }

        if(resultList.length > range)
        {
            size = range
        }
        else
        {
            size = resultList.length
        }

        for(let i = 0; i < size; i++)
        {
            console.log(`question text: ${resultList[i].questionID}`)
            let answers = await collectionAnswer.find({answerID: resultList[i].questionID })
            console.log(`answers: ${answers}`)
            let questionJson = {
                questionType: category,
                questionID: resultList[i].questionID,
                question: resultList[i].question,
                answer1: answers[0].answer_response_1,
                answer2: answers[0].answer_response_2,
                answer3: answers[0].answer_response_3,
                answer4: answers[0].answer_response_4,
                correctAnswer: answers[0].correct_answer_response
            }

            questions.push(questionJson)
        }
        return(questions)
    }
    catch(err)
    {
        console.log(`Error in getting specific question${err}`)
        return([])
    }
}

async function getRandomQuestion(category){
    try
    {
        let questions = []
        let categories = await collectionCategory.find()
        console.log(`categories: ${categories}`)
        let randomCategoryIndex = Math.floor(Math.random() * categories.length)
        let newCategoryID = 0
        let questionType

        if(!category)
        {
            newCategoryID = categories[randomCategoryIndex].categoryID;
            questionType = parseInt(newCategoryID) - 1
        }
        else
        {
            let filteredCategories = await collectionCategory.find({category_name: category})
            newCategoryID = filteredCategories[0].categoryID
            questionType = parseInt(newCategoryID) - 1
        }

        const mongoQuestions = await collectionQuestion.find({categoryID: newCategoryID})

        let randomQuestionIndex = Math.floor(Math.random() * mongoQuestions.length)

        let answers = await collectionAnswer.find({answerID: mongoQuestions[randomQuestionIndex].answerID})

        let questionJson = {
            questionType: categories[questionType].category_name,
            questionID: mongoQuestions[randomQuestionIndex].questionID,
            question: mongoQuestions[randomQuestionIndex].question,
            answer1: answers[0].answer_response_1,
            answer2: answers[0].answer_response_2,
            answer3: answers[0].answer_response_3,
            answer4: answers[0].answer_response_4,
            correctAnswer: answers[0].correct_answer_response
        }
        
        questions.push(questionJson)   
        return(questions)
        
      

    }
    catch(err)
    {
        console.log(err)
    }
}

async function submitQuestion(categoryName,questionText,answerList,correctAnswer){
    try{
        let newCategorybool = true 
        let newCategoryID

        let allCategories = await collectionCategory.find()
        let allQuestions = await collectionQuestion.find()
        let allAnswers = await collectionAnswer.find()

        allCategories.forEach(category => {
            if(category.category_name == categoryName)
            {
                console.log(`category not new`)
                newCategorybool = false
                newCategoryID = category.categoryID
                console.log(`categoryID = ${newCategoryID}`)

            }
        });

        if(newCategorybool)
        {
            newCategoryID = (allCategories.length + 1)
            let newCategory = new collectionCategory({
                categoryID: newCategoryID,
                category_name: categoryName,
            })
            const savedCategory = await newCategory.save();
            console.log("Category saved:", savedCategory);
        }
        newQuestionID = (allQuestions.length + 1)
        newAnswerID = (allAnswers.length + 1)

        let newQuestion = new collectionQuestion({
            questionID: newQuestionID,
            categoryID:newCategoryID,
            question:questionText,
            answerID: newAnswerID,
        })
        let newAnswer = new collectionAnswer({
            answerID: newAnswerID,
            answer_response_1: answerList.answer1,
            answer_response_2: answerList.answer2,
            answer_response_3: answerList.answer3,
            answer_response_4: answerList.answer4,
            correct_answer_response: correctAnswer,
        })

        const savedQuestion = await newQuestion.save();
        const savedAnswers = await newAnswer.save();

        console.log("Question saved:", savedQuestion);
        console.log("Answers saved:", savedAnswers);

        return true

    }
    catch(err)
    {
        console.log(`Error whilst submitting questions: ${error}`)
        return false
    }
}

async function submitQuestionList(jsonList)
{
  let data = await submitQuestion(jsonList.category,jsonList.questionText,jsonList.answers,jsonList.correctAnswer)
  return data
}

module.exports = 
{
    createConnection,
    checkConnection,
    getAllCategories,
    getSpecificQuestions,
    getRandomQuestion,
    submitQuestionList,
}