const express = require('express');
const app = express();
const path = require("path")
const PORT = process.env.QUESTION_APP_PORT || 3000


const DB_Type = process.env.DB_TYPE || "mongo"
const MYSQL_CODE = process.env.MYSQL_CODE || "./mySQL.js"
const MONGO_CODE = process.env.MONGO_CODE || "./mongo.js"

app.use(express.static(__dirname, { index: '/public/html/question_frontend.html'}))

app.use(express.static(path.join(__dirname, '/public/html'))); 
app.use(express.static(path.join(__dirname, '/public/css')));  
app.use(express.static(path.join(__dirname, '/public/javascript')));  

console.log(`DB TYPE = ${DB_Type}`)
console.log(`MYSQL_CODE = ${MYSQL_CODE}`)
console.log(`MONGO_CODE = ${MONGO_CODE}`)

app.use(express.json())

switch(DB_Type)
{
  case 'mysql': db = require(MYSQL_CODE); console.log("mysql is being used",MYSQL_CODE );console.log("db = ",db ); db.createConnectionPool(); break
  case 'mongo': db = require(MONGO_CODE); console.log("mongo is being used",MONGO_CODE);console.log("db = ",db ); db.createConnection() ;break 
  default:
    throw new Error("DB_TYPE environment variable not intialised");
}


// check if it works
if(!db.checkConnection())
{
  app.use(express.static(__dirname, { index: '/public/html/404.html'}))
  // if not exit the program
  console.log(`error with connecting to database`)
  process.exit(1)
}

app.get("/categories", async (req,res) => {
  let categoryArray = []
  try {
    let data = await db.getAllCategories()

    console.log(`data size: ${data.length}`)
    for (let i = 0; i < data.length; i++ )
    {
      console.log(`data[i] : ${data[i]}`)
      console.log(`data[i] : ${data[i].category_name}`)
      let name = data[i].category_name.toLowerCase()
      categoryArray.push(name)
    }
   
    res.json(categoryArray)  
  }catch(err)
  {
    console.log(err)
    res.json([]) 
  }

})


app.get("/question/:category?", async (req, res) => {
  let category = req.params.category;
  let count = req.query.count;
  let categoryArray = []

    // let categoryList = await db.getAllCategories()



  if(!category)
  {
    categoryArray = await db.getRandomQuestion()

  }
  else
  {
    category = req.params.category.toLowerCase();
    if(!count)
    {
      categoryArray = await db.getRandomQuestion(category)
    }
    else
    {
      categoryArray = await db.getSpecificQuestions(category,count)
    }
  }

    // for (let i = 0; i < data.length; i++ )
    // {
    //   let name = data[i].category_name.toLowerCase()
    //   categoryArray.push(name)
    // }
    
  res.json(categoryArray)  
})

// Catch case errors - misspelling of URL
app.get('/*', (req, res) => {
    res.status(400).sendFile(path.join(__dirname, '/public/html/errorcode_400.html'));
  })

// Load the service
app.listen(PORT, () => console.log(`Listening on port ${PORT}`));
