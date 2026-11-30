const mysql = require('mysql2/promise')
let pool;
//const path = require('path');

//require('dotenv').config({path: path.resolve(__dirname, '.env')})

const hostname = process.env.MYSQL_SERVICE || 'mysql';
const username = process.env.MYSQL_USER 
const passwordvar = process.env.MYSQL_PASSWORD 
const databasevar = process.env.MYSQL_DATABASE 
const port = process.env.MYSQL_PORT || 3306;

// const hostname = 'localhost'
// const username = 'admin'
// const passwordvar = 'admin'
// const databasevar = 'quiz'
// const port = 4002;

function createConnectionPool(){
  console.log(`hostname: ${hostname}`)
  console.log(`user: ${username}`)
  console.log(`pass: ${passwordvar}`)
  console.log(`data: ${databasevar}`)
  console.log(`port: ${port}`)
    const poolInfo = 
    {
      host: hostname,
      user: username,
      password: passwordvar,
      database: 'quiz',
      port: port
    }
    poolInfo.waitForConnections = true
    poolInfo.connectionLimit = 10
    poolInfo.queueLimit = 0
    pool = mysql.createPool(poolInfo)
}

async function queryDatabse(query, params = []){
    let connection;
    try
    {
      connection = await pool.getConnection()
      const [rows] = await connection.execute(query,params)
      return rows
    }
    catch(err)
    {
      console.log(`query error: ${err} + ${err.message}`)
      throw(err)
    }
    finally
    {
      if(connection)
      {
        connection.release()
      }
    }
}

async function checkConnection(){
    try
    {
      const check = await queryDatabse(`SELECT 1`)
      console.log(`Database connected`)
      return
    }
    catch(err)
    {
      console.log(`Database not connected :(`)
      console.log(err)
      await pool.end()
    }
}

async function getAllCategories(){
    try
    {
      const results = await queryDatabse(`SELECT * FROM category`)
      return (results)
    }
    catch(err)
    {
      console.log(`Error in running getting categorues: ${err.message}`)
      throw(err)
    }
}

// async function getCategoryName(categoryID){
//   try
//   {
//     const results = await queryDatabse(`SELECT category_name FROM category WHERE categoryID = ${categoryID}`)
//     let name = results[0].category_name;
//     return (name)
//   }
//   catch(err)
//   {
//     console.log(`Error in getting category Name: ${err.message}`)
//     throw(err)
//   }
// }

async function getCategoryID(categoryName){
  try
  {
    const results = await queryDatabse(`SELECT categoryID FROM category WHERE category_name = "${categoryName}"`)
    if (results.length != 0)
    {
      let id = results[0].categoryID;
      id = parseInt(id)
      return (id)
    }
    else
    {
      return (null)
    }


  }
  catch(err)
  {
    console.log(`Error in getting category ID: ${err.message}`)
    throw(err)
  }
}

async function getAnswers(answerID){
  try
  {
    const results = await queryDatabse(`SELECT answer_response_1,answer_response_2,answer_response_3,answer_response_4,correct_answer_response FROM answer WHERE answerID = ${answerID}`)
    if (results.length != 0)
    {
      return (results)
    }
    else
    {
      return (null)
    }


  }
  catch(err)
  {
    console.log(`Error in getting category ID: ${err.message}`)
    throw(err)
  }
}

async function getAllAnswers(){
  try
  {
    const results = await queryDatabse(`SELECT * FROM answer`)
    return(results)
  }
  catch(err)
  {
    console.log(`Error in running queries for all questions: ${err.message}`)
    throw(err)
  }
}


async function getAllQuestions(){
  try
  {
    const results = await queryDatabse(`SELECT * FROM question`)
    return(results)
  }
  catch(err)
  {
    console.log(`Error in running queries for all questions: ${err.message}`)
    throw(err)
  }
}

async function getSpecificQuestions(category,range){
  try
  {
    let questions = []
    let categoryID = await getCategoryID(category)
    const results = await queryDatabse(`SELECT * FROM question WHERE categoryID = ${categoryID}`)
    let size = 0

    if (range < results.length)
    {
      size = range
    }
    else
    {
      size = results.length
    }

    for( let i = 0; i < size; i++)
    {
      answers = await getAnswers(results[i].answerID)
      let questionJson = {}
      questionJson = {
        questionType: category,
        questionID: results[i].questionID,
        question: results[i].question,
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
    console.log(`Error in getting specific questions: ${err.message}`)
    throw(err)
  }
}

async function getRandomQuestion(category){
  try
  {
    let questions = []
    let categories = await getAllCategories()
    let randomCategoryIndex = Math.floor(Math.random() * categories.length)
    let categoryID = 0

    if(!category)
    {

      categoryID = categories[randomCategoryIndex].categoryID;
    }
    else
    {

      categoryID = await getCategoryID(category);

    }

    const results = await queryDatabse(`SELECT * FROM question WHERE categoryID = ${categoryID}`)

    let randomQuestionIndex = Math.floor(Math.random() * results.length)

    answers = await getAnswers(results[randomQuestionIndex].answerID)
    let questionJson = {
      questionType: categories[results[randomQuestionIndex].categoryID].category_name,
      questionID: results[randomQuestionIndex].questionID,
      question: results[randomQuestionIndex].question,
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
    console.log(`Error in getting specific questions: ${err.message}`)
    throw(err)
  }
}

async function insertNewCategory(name,id) {
  try
  {
    const check = await queryDatabse(`INSERT INTO category VALUES (${id},'${name}')`)
    console.log(`Inserted Category successfully`)
  }
  catch(err)
  {
    console.log(`Inserted Category UNsuccessfully`)
    throw(err)
  }
}

async function insertNewQuestion(questionID,categoryID,question,answerID) {
  try
  {
    const check = await queryDatabse(`INSERT INTO question VALUES (${questionID},${categoryID},'${question}',${answerID})`)
    console.log(`Inserted question successfully`)
  }
  catch(err)
  {
    console.log(`Inserted question UNsuccessfully`)
    throw(err)
  }
}

async function insertNewAnswer(answerList,answerID,correctAnswer) {
  try
  {
    const check = await queryDatabse(`INSERT INTO answer VALUES (${answerID},'${answerList.answer1}','${answerList.answer2}','${answerList.answer3}','${answerList.answer4}',${correctAnswer})`)
    console.log(`Inserted answer successfully`)
  }
  catch(err)
  {
    console.log(`Inserted answer UNsuccessfully`)
    throw(err)
  }
}


async function submitQuestion(categoryName,questionText,answerList,correctAnswer){
  try
  {
    let allCategories = await getAllCategories()
    let allQuestions = await getAllQuestions()
    let allAnswers = await getAllAnswers()
    let newCategorybool = true

    allCategories.forEach(category => {
      if(category.category_name == categoryName)
      {
        newCategorybool = false
      }
    });

    if(newCategorybool)
    {
      await insertNewCategory(categoryName,allCategories.length)
      await insertNewAnswer(answerList,allAnswers.length,correctAnswer)
      await insertNewQuestion(allQuestions.length,allCategories.length,questionText,allAnswers.length)
    }
    else
    {
      let categoryID = await getCategoryID(categoryName)
      await insertNewAnswer(answerList,allAnswers.length,correctAnswer)
      await insertNewQuestion(allQuestions.length,categoryID,questionText,allAnswers.length)
    }

    return true
  }
  catch(err)
  {
    console.log(`Error in submitting new question: ${err.message}`)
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
    createConnectionPool,
    checkConnection,
    getAllCategories,
    getSpecificQuestions,
    getRandomQuestion,
    submitQuestion,
    submitQuestionList,
}