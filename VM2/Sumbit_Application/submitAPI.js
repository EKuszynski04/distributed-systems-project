const express = require('express');
const app = express();
const path = require("path")
const PORT = 3200
const axios = require('axios')
const amqp = require('amqplib')
var fs = require('fs');

const multer = require('multer') 
const upload = multer()

const swaggerJsDoc = require('swagger-jsdoc')
const swaggerUI = require('swagger-ui-express')

require('dotenv').config({path: path.resolve(__dirname, '.env')})

app.use(express.static(__dirname, { index: '/public/html/submit_frontend.html'}))

app.use(express.static(path.join(__dirname, '/public/html'))); 
app.use(express.static(path.join(__dirname, '/public/css')));  
app.use(express.static(path.join(__dirname, '/public/javascript'))); 

app.use(express.urlencoded({ extended: false }))
app.use(express.json())

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Submit Microservice',
      version: '1.0.0',
      description: `Demonstrates some http methods included within the submit microservice`,
    },
  },
  apis: ['submitAPI.js'],
}

const swaggerDocs = swaggerJsDoc(options)

const APP_PRODUCER_PORT = process.env.SUBMITTED_QUESTION_PORT || 3201;
const RMQ_PRODUCER_PORT = process.env.RABBITMQ_PORT || 5672;
const RMQ_USER_NAME = process.env.RABBITMQ_USER || 'guest';
const RMQ_PASSWORD = process.env.RABBITMQ_PASS || 'guest';
const RMQ_HOST = process.env.RMQ_HOST || 'rabbitmq';

let gConnection
let gChannel

const VM1_IP = "172.187.233.236"
const VM1_PORT = 4000

// path to the categories json file
const file = '/usr/src/app/categories.json';

let oldCategories

try{
  // read json from file and input it into the oldtypes variable
  const categoryFromFile = fs.readFileSync(file)
  oldCategories = JSON.parse(categoryFromFile)
}
catch(err)
{
  // if file fails to read
  console.log('File empty');
  oldCategories = []
}


app.use('/docs', swaggerUI.serve, swaggerUI.setup(swaggerDocs))



/**
 * @swagger
 * /submit:
 *   post:
 *     summary: Submits question into a rabbitmq queue to then be processed by the moderator
 *     tags:
 *       - SubmitMicroService
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/question'
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/question'
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/question'
 *     responses:
 *       200:
 *         description: |
 *           A message has been sent to the rabbitmq
 *           SUBMITTED_QUESTIONS queue   
 *       204:
 *        description: 
 *          API works however no body was provided
 *       500:
 *        description:
 *          Error with Rabbitmq queue
 
 *components:
 *  schemas:
 *    question:
 *      type: object
 *      properties:
 *        category:
 *          type: string
 *          description: Person's first name
 *          example: Math
 * 
 *        questionText:
 *          type: string
 *          description: Person's last name
 *          example: Whats 2+2?
 * 
 *        answers:
 *          type: object
 *          properties:
 *            answer1:
 *              type: string
 *              description: 1st possible answer
 *              example: 1
 * 
 *            answer2:
 *              type: string
 *              description: 2nd possible answer
 *              example: 2
 * 
 *            answer3:
 *              type: string
 *              description: 3rd possible answer
 *              example: 3
 * 
 *            answer4:
 *              type: string
 *              description: 4th possible answer
 *              example: 4
 *          required:
 *            - answer1
 *            - answer2
 *            - answer3
 *            - answer4
 *          
 *        correctAnswer:
 *          type: string
 *          description: Index value of the correct answer   
 *          example: 4                 
 *          
 * 
 *      required:
 *        - category
 *        - questionText
 *        - answers
 *        - correctAnswer
 *    
*/
app.post("/submit", async (req,res) => {
  let json = req.body

  if(!json)
  {
    res.status(204).send("API works but no body provided")
  }


  try{
    const queue = await gChannel.assertQueue("SUBMITTED_QUESTIONS", {durable: true})
    console.log(`SUBMITTED_QUESTIONS queue created`)
    const buffer = Buffer.from(JSON.stringify(json))
    console.log(`Buffer content: ${buffer.toString('hex')}`)
    const sent = await gChannel.sendToQueue("SUBMITTED_QUESTIONS", buffer, { persistent: true }) 
    console.log(`Message Sent? ${sent}`);
    console.log(json)
    res.status(201).send(`${json} queued`)
    // getFromQueue()
  }
  catch(err)
  {
    console.log(`Failed to send question to queue. ${err}`)
    res.status(500).send(`${err}`)
  }

})

// Params sent as a query string in get
/**
 * @swagger
 * /categories:
 *   get:
 *     summary: |
 *       Returns a list of all the categories found in the quesiton
 *       microservice
 *     responses:
 *       200:
 *        description: A list of all the categories currently stored in the database
 *       204:
 *        description: Microservice is down and data is being read from cache 
 *       500:
 *        description: Microservice is down no data in cache
 */
app.get("/categories", async (req,res) => {
    let categoryArray = []

    try{
      let data = await axios.get(`http://${VM1_IP}:${VM1_PORT}/categories`)
      for (let i = 0; i < data.data.length; i++ )
      {
        let name = data.data[i].toLowerCase()
        categoryArray.push(name)
      }
      try{
        fs.writeFileSync(file,JSON.stringify(data.data))
        oldCategories = categoryArray
        console.log("categories updated!")
        res.json(categoryArray)  
      }
      catch(err)
      {
        oldCategories = categoryArray
        console.log("categories update failed!")
        console.log(`Error : ${err}`)
        res.json(categoryArray)  
      }

    }
    catch(err)
    {
      if(oldCategories.length != 0)
      {
        console.log("Question microservice down reading from categories file!")
        res.status(204).json(oldCategories)  
      }
      else
      {
        console.log("Question microservice down no categories file!")
        res.status(500).send(err)  
      }
    }
    
   

})

app.get("/", async (req,res) => {
  res.status(200).send(" API works");
})


// Catch case errors - misspelling of URL
app.get('/*', (req, res) => {
    res.status(400).sendFile(path.join(__dirname, '/public/html/errorcode_400.html'));
  })

// Load the service
app.listen(PORT, () => console.log(`Listening on port ${PORT}`));


async function closeConnection(connection,channel) {
    try {
        await channel.close()
        await connection.close()
        console.log(`Connection and channel closed`)
      } catch (err) {
        console.log(`Failed to close connection. ${err}`)
      }
}

async function createConnection(URL) {
    try {
        const connection = await amqp.connect(URL)
        console.log(`Connected to rabbitmq using ${URL}`)
    
        const channel = await connection.createChannel() 
        console.log(`Channel created`)
    
        return { connection, channel } 
    
      } catch (err) {
        console.log(`Failed to connect to queue in createConection function`)
        throw err
      }
}

async function createQueueConnection() {
  
    const URL = `amqp://${RMQ_USER_NAME}:${RMQ_PASSWORD}@${RMQ_HOST}:${RMQ_PRODUCER_PORT}/`
    console.log(`URL: ${URL}`)
    try{
        console.log(`connecting to rabbitMQ at ${RMQ_HOST}:${RMQ_PRODUCER_PORT}`) 
        const rmq = await createConnection(URL) 
        gConnection = rmq.connection  
        gChannel = rmq.channel
  

        gConnection.on('error', (err) => {
        terminateApp(err)
        })
        
        gConnection.on('close', (err) => {
        terminateApp(err)
        })

    }
    catch(err)
    {
        terminateApp(err)
    }
}

function terminateApp(error) {
    console.log('Unexpected error: ', error.message ? error.message : error.stack)
  
    if (gConnection) {
      closeConnection(gConnection, gChannel)
      console.log(`Closing connections`)
    }
    
    console.log(`Shutting down node server listening on port ${APP_PRODUCER_PORT}`)
    server.close() 
    console.log(`Closing app with process.exit(1)`)
    process.exit(1)  
}
  

createQueueConnection();




