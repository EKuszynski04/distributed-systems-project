const express = require('express')
const app = express()
const amqp = require('amqplib')
const axios = require('axios')
const path = require("path")
app.use(express.json())
var fs = require('fs');

require('dotenv').config({path: path.resolve(__dirname, '.env')})


app.use(express.static(__dirname, { index: '/public/html/moderate_frontend.html'}))

app.use(express.static(path.join(__dirname, '/public/html'))); 
app.use(express.static(path.join(__dirname, '/public/css')));  
app.use(express.static(path.join(__dirname, '/public/javascript'))); 

let awayHost = process.env.MODERATED_QUESTION_HOST
let awayPort = process.env.MODERATED_QUESTION_PORT

const VM1_PORT = 4000
const VM1_IP = '10.0.0.4'

let gConnectionSubmit
let gChannelSubmit
let gConnectionModerate
let gChannelModerate


let responseBool = true
let message = "Question Submitted"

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



const PORT = process.env.MODERATE_APP_PORT

app.get("/moderate", async (req,res) => {
  

  try{
    questionJSON = await connectSubmitQueue();
    console.log(` questionJSON = ${questionJSON}`)
    res.status(201).json(questionJSON)
  }
  catch(err)
  {
    console.log(` moderate error : ${err}`)
    res.status(500).send(err)
  }
 
})

app.post("/moderate", async (req,res) => {

  let json = req.body

  if(!json)
  {
    res.status(200).send("Invlaid data")
  }

  try{
    let sent = await sendModeratedQuestion(json);
    if(sent)
    {
      res.status(200).send("Successfully Submitted")
    }
    else
    {
      res.status(500).send("Failed submitting")
    }
  }
  catch(err)
  {
    console.log(err)
    res.status(500).send(err)
  }
  
  

})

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
            res.json(oldCategories)  
          }
          else
          {
            console.log("Question microservice down no categories file!")
            res.send(err)  
          }
        }
})

app.get("/", async (req,res) => {
    res.status(200).send(" API works");
})

const server = app.listen(PORT, () => console.log(`Listening on port ${PORT}`));

async function connectSubmitQueue() {
  if(!gConnectionSubmit || !gChannelSubmit)
  {
      try{
        await createQueueConnection(process.env.RABBITMQ_USER,process.env.RABBITMQ_PASS,process.env.VM2_SUBMIT_PRIV_IP,process.env.RABBITMQ_SUBMIT_PORT);
        try{
          console.log("calling the getQuestion function")
          let json = await getQuestion()
          if(!json)
          {
            console.log("returnign null /connectSubmitQueue")
            return null
          }
          else
          {
            console.log("returnign json from /connectSubmitQueue")
            return json
          }
        }
        catch(err)
        {
          console.log(err)
          return null
        }
      }
      catch(err)
      {
        console.log(`Error code from throw: ${err}`)
        throw(err) 
      }
  }
  else
  {
    try{
      console.log("calling the getQuestion function")
      let json = await getQuestion()
      if(!json)
      {
        console.log("returnign null /connectSubmitQueue")
        return null
      }
      else
      {
        console.log("returnign json from /connectSubmitQueue")
        return json
      }
    }
    catch(err)
    {
      console.log(err)
      return null
    }
  }
}

async function getQuestion(){
  console.log("calling get question")
  try{
    await gChannelSubmit.assertQueue("SUBMITTED_QUESTIONS", { durable: true }) 

    let message = await gChannelSubmit.get("SUBMITTED_QUESTIONS", {noAck: false})
    if(!message)
    {
      console.log("returnign null /getQuestion")
      return null
    }
    else
    {
      console.log(`Recieved Message: ${message.content.toString()}`)
      let json = JSON.parse(message.content.toString())
      gChannelSubmit.ack(message)
      return json
    }

  }
  catch(err)
  {
    console.log("Failed to assert SUBMITTED_QUESTIONS queue")
  }
}


async function sendModeratedQuestion(questionData){
  try{
    const queue = await gChannelModerate.assertQueue("MODERATED_QUESTIONS", {durable: true})
    console.log(`MODERATED_QUESTIONS queue created`)
    const buffer = Buffer.from(JSON.stringify(questionData))
    console.log(`Buffer content: ${buffer.toString('hex')}`)
    const sent = await gChannelModerate.sendToQueue("MODERATED_QUESTIONS", buffer, { persistent: true }) 
    console.log(`Message Sent? ${sent}`);
    console.log(questionData)
    return true
  }
  catch(err)
  {
    console.log(`Failed to send question to queue. ${err}`)
    return false
  }
}

async function closeConnection(connection,channel) {
    try {
      if(!channel.closed)
      {
        await channel.close()
        gChannelSubmit = undefined
      }
      if(!connection.closed)
      {
        await connection.close()
        gConnectionSubmit = undefined
      }
      console.log(`Connection and channel closed`)
      } catch (err) {
        console.log(`Failed to close connection. ${err}`)
      }
}

async function createConnection(URL) {
    try {
        const connection = await amqp.connect(URL, {timeout: 2000})
        console.log(`Connected to rabbitmq using ${URL}`)
    
        const channel = await connection.createChannel() 
        console.log(`Channel created`)

        return { connection, channel } 
    
      } catch (err) {
        throw("Connection Terminated")
      }
}

async function createQueueConnection(user,password,hostname,port) {
  
    const URL = `amqp://${user}:${password}@${hostname}:${port}/`
    console.log(`URL: ${URL}`)
    try{
        console.log(`connecting to rabbitMQ at ${process.env.RMQ_HOST}:${process.env.RABBITMQ_PORT}`) 
        const rmq = await createConnection(URL) 
        if(hostname == "rabbitmq")
        {
          gConnectionModerate = rmq.connection  
          gChannelModerate = rmq.channel


          gConnectionModerate.on('error', (err) => {

            terminateApp(err,gConnectionModerate,gChannelModerate)
          })
          
          gChannelModerate.on('close', (err) => {

            terminateApp(err,gConnectionModerate,gChannelModerate)
          })
        }
        else
        {
          gConnectionSubmit = rmq.connection  
          gChannelSubmit = rmq.channel

          gConnectionSubmit.on('error',async (err) => {
            terminateApp(err,gConnectionSubmit,gChannelSubmit)
          })
          
          gChannelSubmit.on('close',async (err) => {
            terminateApp(err,gConnectionSubmit,gChannelSubmit)
          })
          }
      

    }
    catch(err)
    {
      if(hostname === "rabbitmq")
      {

        terminateApp(err,gConnectionModerate,gChannelModerate)
      }
      else
      {
        terminateApp(err,gConnectionSubmit,gChannelSubmit)
      }
    }
}

function terminateApp(error,connection,channel) {
    //console.log('Unexpected error: ', error.message ? error.message : error.stack ? error.stack : "unknown error")
  
    if (connection) {
      closeConnection(connection, channel)
      console.log(`Closing connections`)
    }


    if(connection == gConnectionModerate)
    {
      console.log(`Shutting down node server listening on port ${process.env.MODERATED_QUESTION_PORT}`)
      server.close() 
      console.log(`Closing app with process.exit(1)`)
      process.exit(1)  
    }
    else
    {
      //console.log("local: terminating the submit rabbitmq connection")
      let errorMessage =  error.message ? error.message : error.stack ? error.stack : "Server is down";
      throw(`Connection to submit rabbitmq failed. Reason: ${errorMessage}`)
      // console.log("Retyring to connect to the submit queue ")
      // setTimeout(() => {
      //   let newDelay = delay/1000
      //   console.log(`Retying every : ${newDelay} seconds `);
      //   connectSubmitQueue();
      // },delay)
    }

}
 



createQueueConnection(process.env.RABBITMQ_USER,process.env.RABBITMQ_PASS,process.env.RMQ_HOST,process.env.RABBITMQ_PORT);
